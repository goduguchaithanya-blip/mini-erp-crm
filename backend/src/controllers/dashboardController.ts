import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export const getDashboardSummary = async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 1. Total Customers Count
    const customerCountPromise = query('SELECT COUNT(*) FROM customers');

    // 2. Total Products Count
    const productCountPromise = query('SELECT COUNT(*) FROM products');

    // 3. Total Stock Sum
    const totalStockPromise = query('SELECT SUM(current_stock) as total_stock FROM products');

    // 4. Today's Challans Count & Total Value
    // We sum (ci.quantity * ci.price_at_sale) for all items in challans created today
    const todayChallansPromise = query(
      `SELECT 
         COUNT(DISTINCT ch.id) as challan_count, 
         COALESCE(SUM(ci.quantity * ci.price_at_sale), 0) as total_value
       FROM challans ch
       LEFT JOIN challan_items ci ON ch.id = ci.challan_id
       WHERE ch.created_at >= CURRENT_DATE`
    );

    // 5. Low Stock Products
    const lowStockPromise = query(
      `SELECT id, name, sku, current_stock, minimum_stock_alert, warehouse_location
       FROM products 
       WHERE current_stock <= minimum_stock_alert
       ORDER BY current_stock ASC
       LIMIT 10`
    );

    // 6. Upcoming CRM Follow-ups (ordered by follow-up date)
    const upcomingFollowUpsPromise = query(
      `SELECT id, name, business_name, mobile, email, status, follow_up_date, notes
       FROM customers
       WHERE follow_up_date IS NOT NULL AND status <> 'Inactive'
       ORDER BY follow_up_date ASC
       LIMIT 10`
    );

    // 7. Recent Stock Logs
    const recentStockLogsPromise = query(
      `SELECT sl.id, sl.quantity_changed, sl.movement_type, sl.reason, sl.created_at, 
              p.name as product_name, p.sku as product_sku, u.username
       FROM stock_logs sl
       LEFT JOIN products p ON sl.product_id = p.id
       LEFT JOIN users u ON sl.created_by = u.id
       ORDER BY sl.created_at DESC
       LIMIT 5`
    );

    // 8. Recent Challans
    const recentChallansPromise = query(
      `SELECT ch.id, ch.challan_number, ch.total_quantity, ch.status, ch.created_at,
              c.name as customer_name, c.business_name as customer_business,
              COALESCE(SUM(ci.quantity * ci.price_at_sale), 0) as total_value
       FROM challans ch
       LEFT JOIN customers c ON ch.customer_id = c.id
       LEFT JOIN challan_items ci ON ch.id = ci.challan_id
       GROUP BY ch.id, c.name, c.business_name
       ORDER BY ch.created_at DESC
       LIMIT 5`
    );

    // Run all promises in parallel
    const [
      customerCountRes,
      productCountRes,
      totalStockRes,
      todayChallansRes,
      lowStockRes,
      upcomingFollowUpsRes,
      recentStockLogsRes,
      recentChallansRes
    ] = await Promise.all([
      customerCountPromise,
      productCountPromise,
      totalStockPromise,
      todayChallansPromise,
      lowStockPromise,
      upcomingFollowUpsPromise,
      recentStockLogsPromise,
      recentChallansPromise
    ]);

    return res.json({
      summary: {
        totalCustomers: parseInt(customerCountRes.rows[0].count, 10),
        totalProducts: parseInt(productCountRes.rows[0].count, 10),
        totalStock: parseInt(totalStockRes.rows[0].total_stock, 10) || 0,
        todayChallansCount: parseInt(todayChallansRes.rows[0].challan_count, 10),
        todayChallansValue: parseFloat(todayChallansRes.rows[0].total_value)
      },
      lowStockProducts: lowStockRes.rows,
      upcomingFollowUps: upcomingFollowUpsRes.rows,
      recentActivities: {
        stockLogs: recentStockLogsRes.rows,
        challans: recentChallansRes.rows
      }
    });

  } catch (error) {
    console.error('getDashboardSummary error:', error);
    return res.status(500).json({ message: 'Internal server error computing dashboard metrics.' });
  }
};
