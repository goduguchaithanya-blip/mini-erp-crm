import { Response } from 'express';
import { query, pool } from '../config/db';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { logStockMovement } from '../utils/stockLogger';

export const getProducts = async (req: AuthenticatedRequest, res: Response) => {
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  const offset = (page - 1) * limit;

  const search = (req.query.search as string) || '';
  const category = (req.query.category as string) || '';
  const alertOnly = req.query.alertOnly === 'true';

  try {
    let queryText = 'SELECT * FROM products WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (search) {
      queryText += ` AND (name ILIKE $${paramIndex} OR sku ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (category) {
      queryText += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (alertOnly) {
      queryText += ` AND current_stock <= minimum_stock_alert`;
    }

    // Clone query to count totals
    const countQueryText = queryText.replace('SELECT *', 'SELECT COUNT(*)');

    // Add pagination to search query
    queryText += ` ORDER BY name ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const dataPromise = query(queryText, params);
    const countPromise = query(countQueryText, params.slice(0, paramIndex - 1));

    const [dataResult, countResult] = await Promise.all([dataPromise, countPromise]);
    const totalItems = parseInt(countResult.rows[0].count, 10);
    const totalPages = Math.ceil(totalItems / limit);

    return res.json({
      products: dataResult.rows,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages
      }
    });
  } catch (error) {
    console.error('getProducts error:', error);
    return res.status(500).json({ message: 'Internal server error fetching products.' });
  }
};

export const getProductDetails = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const result = await query('SELECT * FROM products WHERE id = $1', [id]);
    if (!result.rowCount || result.rowCount === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const product = result.rows[0];

    // Fetch recent stock logs
    const logsResult = await query(
      `SELECT sl.id, sl.quantity_changed, sl.movement_type, sl.reason, sl.created_at, u.username as created_by_user 
       FROM stock_logs sl
       LEFT JOIN users u ON sl.created_by = u.id
       WHERE sl.product_id = $1 
       ORDER BY sl.created_at DESC 
       LIMIT 20`,
      [id]
    );

    return res.json({
      product,
      recentStockLogs: logsResult.rows
    });
  } catch (error) {
    console.error('getProductDetails error:', error);
    return res.status(500).json({ message: 'Internal server error fetching product.' });
  }
};

export const createProduct = async (req: AuthenticatedRequest, res: Response) => {
  const { name, sku, category, unit_price, current_stock, minimum_stock_alert, warehouse_location } = req.body;
  const createdBy = req.user?.userId;
  
  // Set file path if uploaded
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if SKU exists
    const skuCheck = await client.query('SELECT id FROM products WHERE sku = $1', [sku.toUpperCase()]);
    if (skuCheck.rowCount && skuCheck.rowCount > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Product with this SKU already exists.' });
    }

    const result = await client.query(
      `INSERT INTO products 
       (name, sku, category, unit_price, current_stock, minimum_stock_alert, warehouse_location, image_url) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING *`,
      [
        name,
        sku.toUpperCase(),
        category,
        unit_price,
        current_stock || 0,
        minimum_stock_alert || 0,
        warehouse_location,
        imageUrl
      ]
    );

    const product = result.rows[0];

    // If initial stock > 0, log stock movement
    if (product.current_stock > 0) {
      await logStockMovement({
        productId: product.id,
        quantityChanged: product.current_stock,
        movementType: 'IN',
        reason: 'Initial stock intake on product creation',
        createdBy
      }, client);
    }

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Product created successfully.',
      product
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('createProduct error:', error);
    return res.status(500).json({ message: 'Internal server error creating product.' });
  } finally {
    client.release();
  }
};

export const updateProduct = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { name, sku, category, unit_price, current_stock, minimum_stock_alert, warehouse_location } = req.body;
  const createdBy = req.user?.userId;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get current product details to compare stock and image
    const existingResult = await client.query('SELECT * FROM products WHERE id = $1', [id]);
    if (!existingResult.rowCount || existingResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Product not found.' });
    }

    const existingProduct = existingResult.rows[0];

    // Check SKU conflict
    if (sku && sku.toUpperCase() !== existingProduct.sku) {
      const skuCheck = await client.query('SELECT id FROM products WHERE sku = $1 AND id <> $2', [sku.toUpperCase(), id]);
      if (skuCheck.rowCount && skuCheck.rowCount > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Product with this SKU already exists.' });
      }
    }

    // Retain old image if no new file is uploaded
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : existingProduct.image_url;

    // Determine stock difference
    const newStock = parseInt(current_stock, 10);
    const oldStock = existingProduct.current_stock;
    const stockChanged = newStock - oldStock;

    const result = await client.query(
      `UPDATE products 
       SET name = $1, sku = $2, category = $3, unit_price = $4, current_stock = $5, 
           minimum_stock_alert = $6, warehouse_location = $7, image_url = $8, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $9 
       RETURNING *`,
      [
        name,
        (sku || existingProduct.sku).toUpperCase(),
        category,
        unit_price,
        newStock,
        minimum_stock_alert,
        warehouse_location,
        imageUrl,
        id
      ]
    );

    const updatedProduct = result.rows[0];

    // Log stock change if any manual stock modification occurred
    if (stockChanged !== 0) {
      await logStockMovement({
        productId: updatedProduct.id,
        quantityChanged: stockChanged,
        movementType: stockChanged > 0 ? 'IN' : 'OUT',
        reason: 'Manual Inventory Adjustment',
        createdBy
      }, client);
    }

    await client.query('COMMIT');

    return res.json({
      message: 'Product updated successfully.',
      product: updatedProduct
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('updateProduct error:', error);
    return res.status(500).json({ message: 'Internal server error updating product.' });
  } finally {
    client.release();
  }
};

export const deleteProduct = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    // Check if product is in any confirmed or draft challans
    const challanItemCheck = await query('SELECT id FROM challan_items WHERE product_id = $1 LIMIT 1', [id]);
    if (challanItemCheck.rowCount && challanItemCheck.rowCount > 0) {
      return res.status(400).json({
        message: 'Cannot delete product as it is associated with existing challan records. Try disabling or adjusting its stock instead.'
      });
    }

    const result = await query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    if (!result.rowCount || result.rowCount === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    return res.json({
      message: 'Product deleted successfully.',
      id: result.rows[0].id
    });
  } catch (error) {
    console.error('deleteProduct error:', error);
    return res.status(500).json({ message: 'Internal server error deleting product.' });
  }
};

export const getProductLogs = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const check = await query('SELECT id FROM products WHERE id = $1', [id]);
    if (!check.rowCount || check.rowCount === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const result = await query(
      `SELECT sl.id, sl.quantity_changed, sl.movement_type, sl.reason, sl.created_at, u.username as created_by_user 
       FROM stock_logs sl
       LEFT JOIN users u ON sl.created_by = u.id
       WHERE sl.product_id = $1 
       ORDER BY sl.created_at DESC`,
      [id]
    );

    return res.json({ logs: result.rows });
  } catch (error) {
    console.error('getProductLogs error:', error);
    return res.status(500).json({ message: 'Internal server error fetching stock logs.' });
  }
};
