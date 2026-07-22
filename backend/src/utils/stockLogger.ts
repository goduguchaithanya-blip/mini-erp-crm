import { pool } from '../config/db';
import { PoolClient } from 'pg';

interface StockLogInput {
  productId: number;
  quantityChanged: number;
  movementType: 'IN' | 'OUT';
  reason: string;
  createdBy?: number | null;
}

export const logStockMovement = async (
  input: StockLogInput,
  client?: PoolClient
) => {
  const { productId, quantityChanged, movementType, reason, createdBy } = input;
  const dbClient = client || pool;

  try {
    const result = await dbClient.query(
      `INSERT INTO stock_logs 
       (product_id, quantity_changed, movement_type, reason, created_by, created_at) 
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) 
       RETURNING *`,
      [productId, Math.abs(quantityChanged), movementType, reason, createdBy || null]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Failed to write stock log:', error);
    throw error;
  }
};
