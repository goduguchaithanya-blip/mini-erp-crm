import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export const getCustomers = async (req: AuthenticatedRequest, res: Response) => {
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  const offset = (page - 1) * limit;

  const search = (req.query.search as string) || '';
  const status = (req.query.status as string) || '';
  const type = (req.query.type as string) || '';

  try {
    let queryText = 'SELECT * FROM customers WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (search) {
      queryText += ` AND (name ILIKE $${paramIndex} OR business_name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR mobile ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (status) {
      queryText += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (type) {
      queryText += ` AND customer_type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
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
      customers: dataResult.rows,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages
      }
    });
  } catch (error) {
    console.error('getCustomers error:', error);
    return res.status(500).json({ message: 'Internal server error fetching customers.' });
  }
};

export const getCustomerDetails = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const result = await query('SELECT * FROM customers WHERE id = $1', [id]);
    if (!result.rowCount || result.rowCount === 0) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    const customer = result.rows[0];

    // Fetch history of challans
    const challansResult = await query(
      `SELECT id, challan_number, total_quantity, status, created_at 
       FROM challans 
       WHERE customer_id = $1 
       ORDER BY created_at DESC 
       LIMIT 10`,
      [id]
    );

    return res.json({
      customer,
      recentChallans: challansResult.rows
    });
  } catch (error) {
    console.error('getCustomerDetails error:', error);
    return res.status(500).json({ message: 'Internal server error fetching customer details.' });
  }
};

export const createCustomer = async (req: AuthenticatedRequest, res: Response) => {
  const { name, mobile, email, business_name, gst_number, customer_type, address, status, follow_up_date, notes } = req.body;

  try {
    const result = await query(
      `INSERT INTO customers 
       (name, mobile, email, business_name, gst_number, customer_type, address, status, follow_up_date, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
       RETURNING *`,
      [
        name,
        mobile,
        email.toLowerCase(),
        business_name,
        gst_number || null,
        customer_type,
        address,
        status || 'Lead',
        follow_up_date || null,
        notes || ''
      ]
    );

    return res.status(201).json({
      message: 'Customer created successfully.',
      customer: result.rows[0]
    });
  } catch (error) {
    console.error('createCustomer error:', error);
    return res.status(500).json({ message: 'Internal server error creating customer.' });
  }
};

export const updateCustomer = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { name, mobile, email, business_name, gst_number, customer_type, address, status, follow_up_date, notes } = req.body;

  try {
    // Check existence
    const check = await query('SELECT id FROM customers WHERE id = $1', [id]);
    if (!check.rowCount || check.rowCount === 0) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    const result = await query(
      `UPDATE customers 
       SET name = $1, mobile = $2, email = $3, business_name = $4, gst_number = $5, 
           customer_type = $6, address = $7, status = $8, follow_up_date = $9, notes = $10, 
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = $11 
       RETURNING *`,
      [
        name,
        mobile,
        email.toLowerCase(),
        business_name,
        gst_number || null,
        customer_type,
        address,
        status,
        follow_up_date || null,
        notes || '',
        id
      ]
    );

    return res.json({
      message: 'Customer updated successfully.',
      customer: result.rows[0]
    });
  } catch (error) {
    console.error('updateCustomer error:', error);
    return res.status(500).json({ message: 'Internal server error updating customer.' });
  }
};

export const deleteCustomer = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    // Check if customer has associated confirmed challans
    const challanCheck = await query('SELECT id FROM challans WHERE customer_id = $1 LIMIT 1', [id]);
    if (challanCheck.rowCount && challanCheck.rowCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete customer as they have active or historical challan records associated.' 
      });
    }

    const result = await query('DELETE FROM customers WHERE id = $1 RETURNING id', [id]);
    if (!result.rowCount || result.rowCount === 0) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    return res.json({
      message: 'Customer deleted successfully.',
      id: result.rows[0].id
    });
  } catch (error) {
    console.error('deleteCustomer error:', error);
    return res.status(500).json({ message: 'Internal server error deleting customer.' });
  }
};

export const addFollowUpNote = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { note, followUpDate } = req.body;
  const username = req.user?.username || 'System';

  try {
    const customerResult = await query('SELECT notes FROM customers WHERE id = $1', [id]);
    if (!customerResult.rowCount || customerResult.rowCount === 0) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    const existingNotes = customerResult.rows[0].notes || '';
    const dateStr = new Date().toLocaleString();
    const formattedNewNote = `[${dateStr} by ${username}]: ${note}`;
    const updatedNotes = existingNotes 
      ? `${formattedNewNote}\n\n${existingNotes}` 
      : formattedNewNote;

    const result = await query(
      `UPDATE customers 
       SET notes = $1, follow_up_date = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 
       RETURNING *`,
      [updatedNotes, followUpDate || null, id]
    );

    return res.json({
      message: 'Follow-up note added successfully.',
      customer: result.rows[0]
    });
  } catch (error) {
    console.error('addFollowUpNote error:', error);
    return res.status(500).json({ message: 'Internal server error saving follow-up.' });
  }
};
