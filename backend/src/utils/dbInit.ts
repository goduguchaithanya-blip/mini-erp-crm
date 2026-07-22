import { pool } from '../config/db';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';

const initializeDatabase = async () => {
  console.log('Starting Database Initialization...');

  try {
    // 1. Read and run schema.sql
    const schemaPath = path.join(__dirname, '../../schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Executing schema.sql...');
    await pool.query(schemaSql);
    console.log('Tables and indexes initialized.');

    // 2. Check if users already exist
    const userCheck = await pool.query('SELECT count(*) FROM users');
    const userCount = parseInt(userCheck.rows[0].count, 10);

    if (userCount === 0) {
      console.log('Seeding default users...');
      
      const roles = [
        { username: 'admin', email: 'admin@erp.com', password: 'Admin@123', role: 'Admin' },
        { username: 'sales', email: 'sales@erp.com', password: 'Sales@123', role: 'Sales' },
        { username: 'warehouse', email: 'warehouse@erp.com', password: 'Warehouse@123', role: 'Warehouse' },
        { username: 'accounts', email: 'accounts@erp.com', password: 'Accounts@123', role: 'Accounts' }
      ];

      for (const u of roles) {
        const hash = await bcrypt.hash(u.password, 10);
        await pool.query(
          'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)',
          [u.username, u.email, hash, u.role]
        );
        console.log(`Seeded user: ${u.username} (${u.role})`);
      }
    } else {
      console.log('Users already exist, skipping user seed.');
    }

    // 3. Seed products if empty
    const productCheck = await pool.query('SELECT count(*) FROM products');
    const productCount = parseInt(productCheck.rows[0].count, 10);

    if (productCount === 0) {
      console.log('Seeding default products...');
      const products = [
        { name: 'UltraHD LED TV 55"', sku: 'TV-LED-55U', category: 'Electronics', price: 549.99, stock: 45, minAlert: 10, loc: 'Aisle A-12' },
        { name: 'Gigabit Router AC1900', sku: 'NET-RTR-AC19', category: 'Networking', price: 89.50, stock: 8, minAlert: 15, loc: 'Aisle B-04' },
        { name: 'Ergonomic Mesh Office Chair', sku: 'FUR-CHR-ERG', category: 'Furniture', price: 179.99, stock: 25, minAlert: 5, loc: 'Aisle D-10' },
        { name: 'Premium Leather Notepad', sku: 'OFF-NPD-LTH', category: 'Stationery', price: 12.99, stock: 150, minAlert: 20, loc: 'Shelf C-03' },
        { name: 'Steel Claw Hammer 16oz', sku: 'TOL-HAM-16S', category: 'Tools', price: 18.50, stock: 4, minAlert: 8, loc: 'Bin E-02' }
      ];

      for (const p of products) {
        await pool.query(
          'INSERT INTO products (name, sku, category, unit_price, current_stock, minimum_stock_alert, warehouse_location) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [p.name, p.sku, p.category, p.price, p.stock, p.minAlert, p.loc]
        );
        console.log(`Seeded product: ${p.name} (SKU: ${p.sku})`);
      }
    } else {
      console.log('Products already exist, skipping product seed.');
    }

    // 4. Seed customers if empty
    const customerCheck = await pool.query('SELECT count(*) FROM customers');
    const customerCount = parseInt(customerCheck.rows[0].count, 10);

    if (customerCount === 0) {
      console.log('Seeding default customers...');
      const customers = [
        { name: 'Apex Distributors', mobile: '9876543210', email: 'info@apexdist.com', business: 'Apex Distribution Group Ltd', gst: '27AAAAA1111A1Z1', type: 'Distributor', address: '102 Industrial Hub, Sector 4, Mumbai, MH', status: 'Active', notes: 'Top performing wholesale partner.' },
        { name: 'City Retailers', mobile: '8765432109', email: 'buying@cityretail.com', business: 'City Retail Marts Pvt Ltd', gst: '27BBBBB2222B2Z2', type: 'Wholesale', address: 'Plot 45, MG Road, Pune, MH', status: 'Active', notes: 'Regular weekly orders.' },
        { name: 'John Doe', mobile: '7654321098', email: 'john.doe@gmail.com', business: 'John Doe Retailers', gst: '', type: 'Retail', address: 'Shop 5, Downtown Market, Thane, MH', status: 'Lead', notes: 'Interested in electronic goods.' },
        { name: 'Legacy Enterprise', mobile: '6543210987', email: 'legacy@gmail.com', business: 'Legacy & Sons Trading Co', gst: '27CCCCC3333C3Z3', type: 'Wholesale', address: 'Chowk Area, Nagpur, MH', status: 'Inactive', notes: 'No transactions in last 6 months.' }
      ];

      for (const c of customers) {
        await pool.query(
          'INSERT INTO customers (name, mobile, email, business_name, gst_number, customer_type, address, status, notes) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
          [c.name, c.mobile, c.email, c.business, c.gst || null, c.type, c.address, c.status, c.notes]
        );
        console.log(`Seeded customer: ${c.name} (${c.type})`);
      }
    } else {
      console.log('Customers already exist, skipping customer seed.');
    }

    console.log('Database initialization completed successfully.');
  } catch (error) {
    console.error('CRITICAL: Database initialization failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
};

if (require.main === module) {
  initializeDatabase();
}

export default initializeDatabase;
