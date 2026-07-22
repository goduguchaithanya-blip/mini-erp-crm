import { Response } from 'express';
import { query, pool } from '../config/db';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { logStockMovement } from '../utils/stockLogger';

const generateChallanNumber = async (): Promise<string> => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
  const prefix = `CH-${dateStr}`;
  // Count existing challans today to make it incremental
  const countResult = await query(
    `SELECT count(*) FROM challans WHERE challan_number LIKE $1`,
    [`${prefix}-%`]
  );
  const count = parseInt(countResult.rows[0].count, 10) + 1;
  const seq = count.toString().padStart(4, '0');
  return `${prefix}-${seq}`;
};

export const getChallans = async (req: AuthenticatedRequest, res: Response) => {
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  const offset = (page - 1) * limit;

  const search = (req.query.search as string) || '';
  const status = (req.query.status as string) || '';

  try {
    let queryText = `
      SELECT ch.*, c.name as customer_name, c.business_name as customer_business, u.username as created_by_user
      FROM challans ch
      LEFT JOIN customers c ON ch.customer_id = c.id
      LEFT JOIN users u ON ch.created_by = u.id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramIndex = 1;

    if (search) {
      queryText += ` AND (ch.challan_number ILIKE $${paramIndex} OR c.name ILIKE $${paramIndex} OR c.business_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (status) {
      queryText += ` AND ch.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    // Clone query to count totals
    const countQueryText = `
      SELECT COUNT(*) 
      FROM challans ch
      LEFT JOIN customers c ON ch.customer_id = c.id
      WHERE 1=1
      ${search ? ` AND (ch.challan_number ILIKE $1 OR c.name ILIKE $1 OR c.business_name ILIKE $1)` : ''}
      ${status ? ` AND ch.status = ${search ? '$2' : '$1'}` : ''}
    `;

    // Add pagination to search query
    queryText += ` ORDER BY ch.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const dataPromise = query(queryText, params);
    const countPromise = query(countQueryText, params.slice(0, paramIndex - 1));

    const [dataResult, countResult] = await Promise.all([dataPromise, countPromise]);
    const totalItems = parseInt(countResult.rows[0].count, 10);
    const totalPages = Math.ceil(totalItems / limit);

    return res.json({
      challans: dataResult.rows,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages
      }
    });
  } catch (error) {
    console.error('getChallans error:', error);
    return res.status(500).json({ message: 'Internal server error fetching challans.' });
  }
};

export const getChallanDetails = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const challanResult = await query(
      `SELECT ch.*, c.name as customer_name, c.email as customer_email, c.mobile as customer_mobile, 
              c.business_name as customer_business, c.address as customer_address, c.gst_number as customer_gst,
              u.username as created_by_user
       FROM challans ch
       LEFT JOIN customers c ON ch.customer_id = c.id
       LEFT JOIN users u ON ch.created_by = u.id
       WHERE ch.id = $1`,
      [id]
    );

    if (!challanResult.rowCount || challanResult.rowCount === 0) {
      return res.status(404).json({ message: 'Challan not found.' });
    }

    const challan = challanResult.rows[0];

    const itemsResult = await query(
      `SELECT ci.*, p.name as current_product_name, p.sku as current_sku
       FROM challan_items ci
       LEFT JOIN products p ON ci.product_id = p.id
       WHERE ci.challan_id = $1`,
      [id]
    );

    return res.json({
      challan,
      items: itemsResult.rows
    });
  } catch (error) {
    console.error('getChallanDetails error:', error);
    return res.status(500).json({ message: 'Internal server error fetching challan details.' });
  }
};

export const createChallan = async (req: AuthenticatedRequest, res: Response) => {
  const { customerId, items, status } = req.body; // status can be 'Draft' or 'Confirmed'
  const createdBy = req.user?.userId;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'At least one product item is required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Verify customer exists
    const customerCheck = await client.query('SELECT id FROM customers WHERE id = $1', [customerId]);
    if (!customerCheck.rowCount || customerCheck.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Invalid customer selected.' });
    }

    const isConfirmed = status === 'Confirmed';
    const challanNumber = await generateChallanNumber();

    let totalQuantity = 0;
    const processedItems = [];

    // 2. Process and validate products
    for (const item of items) {
      const { productId, quantity } = item;

      if (!productId || quantity <= 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Invalid product or quantity specified.' });
      }

      // Lock row for product to prevent race condition updates
      const productCheck = await client.query(
        'SELECT * FROM products WHERE id = $1 FOR UPDATE',
        [productId]
      );

      if (!productCheck.rowCount || productCheck.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ message: `Product (ID: ${productId}) not found.` });
      }

      const product = productCheck.rows[0];

      // Check stock limit if confirming
      if (isConfirmed && product.current_stock < quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: `Insufficient stock for product: "${product.name}". Required: ${quantity}, Available: ${product.current_stock}.`
        });
      }

      totalQuantity += quantity;

      // Save snapshots and update stock in memory
      processedItems.push({
        productId,
        quantity,
        priceAtSale: product.unit_price,
        productSnapshot: {
          id: product.id,
          name: product.name,
          sku: product.sku,
          category: product.category,
          unit_price: product.unit_price,
          warehouse_location: product.warehouse_location,
          image_url: product.image_url
        },
        productRef: product
      });
    }

    // 3. Create Challan record
    const challanResult = await client.query(
      `INSERT INTO challans (challan_number, customer_id, total_quantity, status, created_by, created_at, updated_at) 
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) 
       RETURNING *`,
      [challanNumber, customerId, totalQuantity, status || 'Draft', createdBy]
    );

    const challan = challanResult.rows[0];

    // 4. Save items & perform inventory updates
    for (const pItem of processedItems) {
      await client.query(
        `INSERT INTO challan_items (challan_id, product_id, quantity, price_at_sale, product_snapshot) 
         VALUES ($1, $2, $3, $4, $5)`,
        [challan.id, pItem.productId, pItem.quantity, pItem.priceAtSale, pItem.productSnapshot]
      );

      if (isConfirmed) {
        // Decrement stock
        const newStock = pItem.productRef.current_stock - pItem.quantity;
        await client.query(
          'UPDATE products SET current_stock = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [newStock, pItem.productId]
        );

        // Log Stock Movement
        await logStockMovement({
          productId: pItem.productId,
          quantityChanged: pItem.quantity,
          movementType: 'OUT',
          reason: `Challan Confirmed: ${challanNumber}`,
          createdBy
        }, client);
      }
    }

    await client.query('COMMIT');
    return res.status(201).json({
      message: `Challan ${challanNumber} created successfully in ${status} status.`,
      challan
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('createChallan error:', error);
    return res.status(500).json({ message: 'Internal server error creating sales challan.' });
  } finally {
    client.release();
  }
};

export const updateChallanStatus = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body; // 'Confirmed' or 'Cancelled'
  const createdBy = req.user?.userId;

  if (!['Confirmed', 'Cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status change request.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock challan row
    const challanCheck = await client.query('SELECT * FROM challans WHERE id = $1 FOR UPDATE', [id]);
    if (!challanCheck.rowCount || challanCheck.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Challan not found.' });
    }

    const challan = challanCheck.rows[0];
    const oldStatus = challan.status;

    if (oldStatus === status) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: `Challan is already in ${status} status.` });
    }

    // ERP Rule Checks
    if (oldStatus === 'Cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Cannot reactivate a cancelled challan.' });
    }

    if (oldStatus === 'Confirmed' && status === 'Confirmed') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Challan is already confirmed.' });
    }

    // Fetch items in the challan
    const itemsResult = await client.query('SELECT * FROM challan_items WHERE challan_id = $1', [id]);
    const items = itemsResult.rows;

    // Transition 1: Draft -> Confirmed (Reduces stock)
    if (oldStatus === 'Draft' && status === 'Confirmed') {
      for (const item of items) {
        // Lock product
        const prodResult = await client.query('SELECT * FROM products WHERE id = $1 FOR UPDATE', [item.product_id]);
        if (!prodResult.rowCount || prodResult.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ message: `Product referenced in challan items (ID: ${item.product_id}) not found.` });
        }

        const product = prodResult.rows[0];

        if (product.current_stock < item.quantity) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            message: `Insufficient stock for product: "${product.name}". Required: ${item.quantity}, Available: ${product.current_stock}.`
          });
        }

        // Decrement Stock
        const newStock = product.current_stock - item.quantity;
        await client.query('UPDATE products SET current_stock = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [newStock, item.product_id]);

        // Log Stock Movement
        await logStockMovement({
          productId: item.product_id,
          quantityChanged: item.quantity,
          movementType: 'OUT',
          reason: `Challan Confirmed: ${challan.challan_number}`,
          createdBy
        }, client);
      }
    }

    // Transition 2: Confirmed -> Cancelled (Restores stock)
    if (oldStatus === 'Confirmed' && status === 'Cancelled') {
      for (const item of items) {
        if (!item.product_id) continue; // If product was deleted, skip stock adjustment

        // Lock product
        const prodResult = await client.query('SELECT * FROM products WHERE id = $1 FOR UPDATE', [item.product_id]);
        if (prodResult.rowCount && prodResult.rowCount > 0) {
          const product = prodResult.rows[0];
          // Increment stock
          const newStock = product.current_stock + item.quantity;
          await client.query('UPDATE products SET current_stock = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [newStock, item.product_id]);

          // Log Stock Movement
          await logStockMovement({
            productId: item.product_id,
            quantityChanged: item.quantity,
            movementType: 'IN',
            reason: `Challan Cancelled: ${challan.challan_number}`,
            createdBy
          }, client);
        }
      }
    }

    // Transition 3: Draft -> Cancelled (No stock action needed)
    // Handled simply by updating status

    // Update status in db
    const updatedResult = await client.query(
      `UPDATE challans SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
      [status, id]
    );

    await client.query('COMMIT');
    return res.json({
      message: `Challan status updated from ${oldStatus} to ${status}.`,
      challan: updatedResult.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('updateChallanStatus error:', error);
    return res.status(500).json({ message: 'Internal server error updating challan status.' });
  } finally {
    client.release();
  }
};
