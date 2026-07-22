import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';

// Local JSON Database file path
const DB_FILE = path.join(__dirname, '../../../db.json');

// Interface for DB Schema
interface DatabaseSchema {
  users: any[];
  customers: any[];
  products: any[];
  stock_logs: any[];
  challans: any[];
  challan_items: any[];
}

// Default Seed Data
const getInitialSchema = async (): Promise<DatabaseSchema> => {
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const salesHash = await bcrypt.hash('Sales@123', 10);
  const warehouseHash = await bcrypt.hash('Warehouse@123', 10);
  const accountsHash = await bcrypt.hash('Accounts@123', 10);

  return {
    users: [
      { id: 1, username: 'admin', email: 'admin@erp.com', password_hash: adminHash, role: 'Admin', created_at: new Date().toISOString() },
      { id: 2, username: 'sales', email: 'sales@erp.com', password_hash: salesHash, role: 'Sales', created_at: new Date().toISOString() },
      { id: 3, username: 'warehouse', email: 'warehouse@erp.com', password_hash: warehouseHash, role: 'Warehouse', created_at: new Date().toISOString() },
      { id: 4, username: 'accounts', email: 'accounts@erp.com', password_hash: accountsHash, role: 'Accounts', created_at: new Date().toISOString() }
    ],
    customers: [
      { id: 1, name: 'Apex Distributors', mobile: '9876543210', email: 'info@apexdist.com', business_name: 'Apex Distribution Group Ltd', gst_number: '27AAAAA1111A1Z1', customer_type: 'Distributor', address: '102 Industrial Hub, Sector 4, Mumbai, MH', status: 'Active', follow_up_date: new Date(Date.now() + 86400000 * 3).toISOString(), notes: 'Top performing wholesale partner.', created_at: new Date().toISOString() },
      { id: 2, name: 'City Retailers', mobile: '8765432109', email: 'buying@cityretail.com', business_name: 'City Retail Marts Pvt Ltd', gst_number: '27BBBBB2222B2Z2', customer_type: 'Wholesale', address: 'Plot 45, MG Road, Pune, MH', status: 'Active', follow_up_date: null, notes: 'Regular weekly orders.', created_at: new Date().toISOString() },
      { id: 3, name: 'John Doe', mobile: '7654321098', email: 'john.doe@gmail.com', business_name: 'John Doe Retailers', gst_number: '', customer_type: 'Retail', address: 'Shop 5, Downtown Market, Thane, MH', status: 'Lead', follow_up_date: new Date().toISOString(), notes: 'Interested in electronic goods.', created_at: new Date().toISOString() }
    ],
    products: [
      { id: 1, name: 'UltraHD LED TV 55"', sku: 'TV-LED-55U', category: 'Electronics', unit_price: '549.99', current_stock: 45, minimum_stock_alert: 10, warehouse_location: 'Aisle A-12', image_url: null, created_at: new Date().toISOString() },
      { id: 2, name: 'Gigabit Router AC1900', sku: 'NET-RTR-AC19', category: 'Networking', unit_price: '89.50', current_stock: 8, minimum_stock_alert: 15, warehouse_location: 'Aisle B-04', image_url: null, created_at: new Date().toISOString() },
      { id: 3, name: 'Ergonomic Mesh Office Chair', sku: 'FUR-CHR-ERG', category: 'Furniture', unit_price: '179.99', current_stock: 25, minimum_stock_alert: 5, warehouse_location: 'Aisle D-10', image_url: null, created_at: new Date().toISOString() },
      { id: 4, name: 'Premium Leather Notepad', sku: 'OFF-NPD-LTH', category: 'Stationery', unit_price: '12.99', current_stock: 150, minimum_stock_alert: 20, warehouse_location: 'Shelf C-03', image_url: null, created_at: new Date().toISOString() }
    ],
    stock_logs: [],
    challans: [],
    challan_items: []
  };
};

// Read Database
const readDb = (): DatabaseSchema => {
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      users: [],
      customers: [],
      products: [],
      stock_logs: [],
      challans: [],
      challan_items: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const content = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error('Error reading database file, returning empty schema:', error);
    return { users: [], customers: [], products: [], stock_logs: [], challans: [], challan_items: [] };
  }
};

// Write Database
const writeDb = (data: DatabaseSchema) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// Seed on module load if empty
(async () => {
  if (!fs.existsSync(DB_FILE)) {
    const initial = await getInitialSchema();
    writeDb(initial);
    console.log('JSON Database initialized and seeded successfully at:', DB_FILE);
  } else {
    const current = readDb();
    if (current.users.length === 0) {
      const initial = await getInitialSchema();
      writeDb(initial);
      console.log('JSON Database seeded (users were empty).');
    }
  }
})();

// Mock Postgres Pool connection API (Cast as any to bypass Strict types check)
export const pool: any = {
  connect: async () => {
    return {
      query: async (text: string, params?: any[]) => {
        return executeMockQuery(text, params);
      },
      release: () => {}
    };
  },
  query: async (text: string, params?: any[]) => {
    return executeMockQuery(text, params);
  },
  end: async () => {
    console.log('Mock database connection pool ended.');
  }
};

export const query = async (text: string, params?: any[]) => {
  return executeMockQuery(text, params);
};

// MOCK SQL PARSER & EXECUTOR
const executeMockQuery = (sql: string, params: any[] = []): { rows: any[]; rowCount: number } => {
  const cleanSql = sql.trim().replace(/\s+/g, ' ');
  const db = readDb();

  // ----------------------------------------------------
  // 1. USERS
  // ----------------------------------------------------
  if (cleanSql.startsWith('SELECT count(*) FROM users') || cleanSql.startsWith('SELECT COUNT(*) FROM users')) {
    return { rows: [{ count: db.users.length.toString() }], rowCount: 1 };
  }

  if (cleanSql.includes('FROM users WHERE username = $1 OR email = $2')) {
    const search = params[0].toLowerCase();
    const found = db.users.find(u => u.username.toLowerCase() === search || u.email.toLowerCase() === search);
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  if (cleanSql.startsWith('INSERT INTO users')) {
    const nextId = db.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    const newUser = {
      id: nextId,
      username: params[0],
      email: params[1],
      password_hash: params[2],
      role: params[3],
      created_at: new Date().toISOString()
    };
    db.users.push(newUser);
    writeDb(db);
    return { rows: [newUser], rowCount: 1 };
  }

  if (cleanSql.includes('FROM users WHERE id = $1')) {
    const id = params[0];
    const found = db.users.find(u => u.id === id);
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  // ----------------------------------------------------
  // 2. CUSTOMERS
  // ----------------------------------------------------
  if (cleanSql.startsWith('SELECT * FROM customers WHERE 1=1') || cleanSql.startsWith('SELECT COUNT(*) FROM customers WHERE 1=1')) {
    let filtered = [...db.customers];
    
    let searchVal = '';
    let statusVal = '';
    let typeVal = '';

    if (params.length > 0) {
      params.forEach(p => {
        if (typeof p === 'string') {
          if (p.startsWith('%') && p.endsWith('%')) {
            searchVal = p.replace(/%/g, '').toLowerCase();
          } else if (['Lead', 'Active', 'Inactive'].includes(p)) {
            statusVal = p;
          } else if (['Retail', 'Wholesale', 'Distributor'].includes(p)) {
            typeVal = p;
          }
        }
      });
    }

    if (searchVal) {
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(searchVal) || 
        c.business_name.toLowerCase().includes(searchVal) || 
        c.email.toLowerCase().includes(searchVal) ||
        c.mobile.toLowerCase().includes(searchVal)
      );
    }
    if (statusVal) {
      filtered = filtered.filter(c => c.status === statusVal);
    }
    if (typeVal) {
      filtered = filtered.filter(c => c.customer_type === typeVal);
    }

    if (cleanSql.startsWith('SELECT COUNT(*)')) {
      return { rows: [{ count: filtered.length.toString() }], rowCount: 1 };
    }

    filtered.sort((a, b) => a.name.localeCompare(b.name));
    
    const limit = params[params.length - 2] || 10;
    const offset = params[params.length - 1] || 0;
    const paginated = filtered.slice(offset, offset + limit);

    return { rows: paginated, rowCount: paginated.length };
  }

  if (cleanSql.startsWith('SELECT COUNT(*) FROM customers')) {
    return { rows: [{ count: db.customers.length.toString() }], rowCount: 1 };
  }

  if (cleanSql.startsWith('SELECT * FROM customers WHERE id = $1')) {
    const id = parseInt(params[0], 10);
    const found = db.customers.find(c => c.id === id);
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  if (cleanSql.startsWith('SELECT notes FROM customers WHERE id = $1')) {
    const id = parseInt(params[0], 10);
    const found = db.customers.find(c => c.id === id);
    return { rows: found ? [{ notes: found.notes }] : [], rowCount: found ? 1 : 0 };
  }

  if (cleanSql.startsWith('INSERT INTO customers')) {
    const nextId = db.customers.reduce((max, c) => Math.max(max, c.id), 0) + 1;
    const newCust = {
      id: nextId,
      name: params[0],
      mobile: params[1],
      email: params[2],
      business_name: params[3],
      gst_number: params[4],
      customer_type: params[5],
      address: params[6],
      status: params[7],
      follow_up_date: params[8],
      notes: params[9],
      created_at: new Date().toISOString()
    };
    db.customers.push(newCust);
    writeDb(db);
    return { rows: [newCust], rowCount: 1 };
  }

  if (cleanSql.startsWith('UPDATE customers SET name = $1')) {
    const id = parseInt(params[10], 10);
    const idx = db.customers.findIndex(c => c.id === id);
    if (idx !== -1) {
      db.customers[idx] = {
        ...db.customers[idx],
        name: params[0],
        mobile: params[1],
        email: params[2],
        business_name: params[3],
        gst_number: params[4],
        customer_type: params[5],
        address: params[6],
        status: params[7],
        follow_up_date: params[8],
        notes: params[9],
        updated_at: new Date().toISOString()
      };
      writeDb(db);
      return { rows: [db.customers[idx]], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (cleanSql.startsWith('UPDATE customers SET notes = $1')) {
    const id = parseInt(params[2], 10);
    const idx = db.customers.findIndex(c => c.id === id);
    if (idx !== -1) {
      db.customers[idx].notes = params[0];
      db.customers[idx].follow_up_date = params[1];
      db.customers[idx].updated_at = new Date().toISOString();
      writeDb(db);
      return { rows: [db.customers[idx]], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (cleanSql.startsWith('DELETE FROM customers WHERE id = $1')) {
    const id = parseInt(params[0], 10);
    const found = db.customers.find(c => c.id === id);
    if (found) {
      db.customers = db.customers.filter(c => c.id !== id);
      writeDb(db);
      return { rows: [found], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  // ----------------------------------------------------
  // 3. PRODUCTS
  // ----------------------------------------------------
  if (cleanSql.startsWith('SELECT * FROM products WHERE 1=1') || cleanSql.startsWith('SELECT COUNT(*) FROM products WHERE 1=1')) {
    let filtered = [...db.products];

    let searchVal = '';
    let categoryVal = '';
    let alertOnly = cleanSql.includes('current_stock <= minimum_stock_alert');

    if (params.length > 0) {
      params.forEach(p => {
        if (typeof p === 'string') {
          if (p.startsWith('%') && p.endsWith('%')) {
            searchVal = p.replace(/%/g, '').toLowerCase();
          } else if (['Electronics', 'Networking', 'Furniture', 'Stationery', 'Tools', 'Apparel'].includes(p)) {
            categoryVal = p;
          }
        }
      });
    }

    if (searchVal) {
      filtered = filtered.filter(p => p.name.toLowerCase().includes(searchVal) || p.sku.toLowerCase().includes(searchVal));
    }
    if (categoryVal) {
      filtered = filtered.filter(p => p.category === categoryVal);
    }
    if (alertOnly) {
      filtered = filtered.filter(p => p.current_stock <= p.minimum_stock_alert);
    }

    if (cleanSql.startsWith('SELECT COUNT(*)')) {
      return { rows: [{ count: filtered.length.toString() }], rowCount: 1 };
    }

    filtered.sort((a, b) => a.name.localeCompare(b.name));
    const limit = params[params.length - 2] || 10;
    const offset = params[params.length - 1] || 0;
    const paginated = filtered.slice(offset, offset + limit);

    return { rows: paginated, rowCount: paginated.length };
  }

  if (cleanSql.startsWith('SELECT SUM(current_stock)')) {
    const sum = db.products.reduce((acc, p) => acc + p.current_stock, 0);
    return { rows: [{ total_stock: sum.toString() }], rowCount: 1 };
  }

  if (cleanSql.startsWith('SELECT COUNT(*) FROM products')) {
    return { rows: [{ count: db.products.length.toString() }], rowCount: 1 };
  }

  if (cleanSql.startsWith('SELECT * FROM products WHERE id = $1')) {
    const id = parseInt(params[0], 10);
    const found = db.products.find(p => p.id === id);
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  if (cleanSql.startsWith('SELECT id FROM products WHERE sku = $1')) {
    const sku = params[0].toUpperCase();
    const found = db.products.find(p => p.sku === sku);
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  if (cleanSql.startsWith('SELECT id FROM products WHERE sku = $1 AND id <> $2')) {
    const sku = params[0].toUpperCase();
    const id = parseInt(params[1], 10);
    const found = db.products.find(p => p.sku === sku && p.id !== id);
    return { rows: found ? [found] : [], rowCount: found ? 1 : 0 };
  }

  if (cleanSql.startsWith('INSERT INTO products')) {
    const nextId = db.products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    const newProd = {
      id: nextId,
      name: params[0],
      sku: params[1],
      category: params[2],
      unit_price: params[3].toString(),
      current_stock: parseInt(params[4], 10),
      minimum_stock_alert: parseInt(params[5], 10),
      warehouse_location: params[6],
      image_url: params[7],
      created_at: new Date().toISOString()
    };
    db.products.push(newProd);
    writeDb(db);
    return { rows: [newProd], rowCount: 1 };
  }

  if (cleanSql.startsWith('UPDATE products SET name = $1')) {
    const id = parseInt(params[8], 10);
    const idx = db.products.findIndex(p => p.id === id);
    if (idx !== -1) {
      db.products[idx] = {
        ...db.products[idx],
        name: params[0],
        sku: params[1],
        category: params[2],
        unit_price: params[3].toString(),
        current_stock: parseInt(params[4], 10),
        minimum_stock_alert: parseInt(params[5], 10),
        warehouse_location: params[6],
        image_url: params[7],
        updated_at: new Date().toISOString()
      };
      writeDb(db);
      return { rows: [db.products[idx]], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (cleanSql.startsWith('UPDATE products SET current_stock = $1')) {
    const stock = parseInt(params[0], 10);
    const id = parseInt(params[1], 10);
    const idx = db.products.findIndex(p => p.id === id);
    if (idx !== -1) {
      db.products[idx].current_stock = stock;
      db.products[idx].updated_at = new Date().toISOString();
      writeDb(db);
      return { rows: [db.products[idx]], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (cleanSql.startsWith('DELETE FROM products WHERE id = $1')) {
    const id = parseInt(params[0], 10);
    const found = db.products.find(p => p.id === id);
    if (found) {
      db.products = db.products.filter(p => p.id !== id);
      writeDb(db);
      return { rows: [found], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  // ----------------------------------------------------
  // 4. STOCK MOVEMENT LOGS
  // ----------------------------------------------------
  if (cleanSql.startsWith('SELECT sl.id, sl.quantity_changed, sl.movement_type, sl.reason, sl.created_at')) {
    const id = parseInt(params[0], 10);
    let filtered = db.stock_logs.filter(l => l.product_id === id);
    
    const logs = filtered.map(l => {
      const u = db.users.find(usr => usr.id === l.created_by);
      const p = db.products.find(prod => prod.id === l.product_id);
      return {
        ...l,
        username: u ? u.username : 'System',
        product_name: p ? p.name : 'Unknown Product',
        product_sku: p ? p.sku : 'N/A',
        created_by_user: u ? u.username : 'System'
      };
    });

    logs.sort((a, b) => b.created_at.localeCompare(a.created_at));
    const limitIdx = cleanSql.indexOf('LIMIT');
    if (limitIdx !== -1) {
      const limit = parseInt(cleanSql.substring(limitIdx + 6).trim(), 10) || 20;
      return { rows: logs.slice(0, limit), rowCount: logs.slice(0, limit).length };
    }
    return { rows: logs, rowCount: logs.length };
  }

  if (cleanSql.startsWith('SELECT sl.id, sl.quantity_changed, sl.movement_type, sl.reason, sl.created_at, p.name as product_name')) {
    const logs = db.stock_logs.map(l => {
      const u = db.users.find(usr => usr.id === l.created_by);
      const p = db.products.find(prod => prod.id === l.product_id);
      return {
        ...l,
        username: u ? u.username : 'System',
        product_name: p ? p.name : 'Unknown Product',
        product_sku: p ? p.sku : 'N/A'
      };
    });
    logs.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { rows: logs.slice(0, 5), rowCount: logs.slice(0, 5).length };
  }

  if (cleanSql.startsWith('INSERT INTO stock_logs')) {
    const nextId = db.stock_logs.reduce((max, l) => Math.max(max, l.id), 0) + 1;
    const newLog = {
      id: nextId,
      product_id: params[0],
      quantity_changed: params[1],
      movement_type: params[2],
      reason: params[3],
      created_by: params[4],
      created_at: new Date().toISOString()
    };
    db.stock_logs.push(newLog);
    writeDb(db);
    return { rows: [newLog], rowCount: 1 };
  }

  // ----------------------------------------------------
  // 5. SALES CHALLANS
  // ----------------------------------------------------
  if (cleanSql.startsWith('SELECT count(*) FROM challans WHERE challan_number LIKE $1')) {
    const match = params[0].replace(/%/g, '');
    const count = db.challans.filter(ch => ch.challan_number.includes(match)).length;
    return { rows: [{ count: count.toString() }], rowCount: 1 };
  }

  if (cleanSql.startsWith('SELECT ch.*, c.name as customer_name') && cleanSql.includes('WHERE 1=1')) {
    let filtered = [...db.challans];

    let searchVal = '';
    let statusVal = '';

    if (params.length > 0) {
      params.forEach(p => {
        if (typeof p === 'string') {
          if (p.startsWith('%') && p.endsWith('%')) {
            searchVal = p.replace(/%/g, '').toLowerCase();
          } else if (['Draft', 'Confirmed', 'Cancelled'].includes(p)) {
            statusVal = p;
          }
        }
      });
    }

    if (searchVal) {
      filtered = filtered.filter(ch => {
        const c = db.customers.find(cust => cust.id === ch.customer_id);
        return ch.challan_number.toLowerCase().includes(searchVal) || 
               (c && (c.name.toLowerCase().includes(searchVal) || c.business_name.toLowerCase().includes(searchVal)));
      });
    }

    if (statusVal) {
      filtered = filtered.filter(ch => ch.status === statusVal);
    }

    const enriched = filtered.map(ch => {
      const c = db.customers.find(cust => cust.id === ch.customer_id);
      const u = db.users.find(usr => usr.id === ch.created_by);
      const items = db.challan_items.filter(item => item.challan_id === ch.id);
      const value = items.reduce((acc, item) => acc + (item.quantity * parseFloat(item.price_at_sale)), 0);

      return {
        ...ch,
        customer_name: c ? c.name : 'Unknown Customer',
        customer_business: c ? c.business_name : 'N/A',
        created_by_user: u ? u.username : 'System',
        total_value: value
      };
    });

    if (cleanSql.includes('SELECT COUNT(*)')) {
      return { rows: [{ count: enriched.length.toString() }], rowCount: 1 };
    }

    enriched.sort((a, b) => b.created_at.localeCompare(a.created_at));
    const limit = params[params.length - 2] || 10;
    const offset = params[params.length - 1] || 0;
    const paginated = enriched.slice(offset, offset + limit);

    return { rows: paginated, rowCount: paginated.length };
  }

  if (cleanSql.includes('COUNT(DISTINCT ch.id) as challan_count')) {
    const today = new Date().toISOString().slice(0, 10);
    const todayChallans = db.challans.filter(ch => ch.created_at.startsWith(today));
    
    let totalVal = 0;
    todayChallans.forEach(ch => {
      const items = db.challan_items.filter(it => it.challan_id === ch.id);
      items.forEach(it => {
        totalVal += it.quantity * parseFloat(it.price_at_sale);
      });
    });

    return {
      rows: [{
        challan_count: todayChallans.length.toString(),
        total_value: totalVal.toString()
      }],
      rowCount: 1
    };
  }

  if (cleanSql.startsWith('SELECT id, name, business_name, mobile, email, status, follow_up_date, notes FROM customers WHERE follow_up_date IS NOT NULL')) {
    let list = db.customers.filter(c => c.follow_up_date !== null && c.status !== 'Inactive');
    list.sort((a, b) => a.follow_up_date.localeCompare(b.follow_up_date));
    return { rows: list.slice(0, 10), rowCount: list.slice(0, 10).length };
  }

  if (cleanSql.startsWith('SELECT ch.id, ch.challan_number, ch.total_quantity, ch.status, ch.created_at')) {
    const enriched = db.challans.map(ch => {
      const c = db.customers.find(cust => cust.id === ch.customer_id);
      const items = db.challan_items.filter(item => item.challan_id === ch.id);
      const value = items.reduce((acc, item) => acc + (item.quantity * parseFloat(item.price_at_sale)), 0);

      return {
        ...ch,
        customer_name: c ? c.name : 'Unknown Customer',
        customer_business: c ? c.business_name : 'N/A',
        total_value: value
      };
    });
    enriched.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { rows: enriched.slice(0, 5), rowCount: enriched.slice(0, 5).length };
  }

  if (cleanSql.startsWith('SELECT ch.*, c.name as customer_name, c.email as customer_email') || cleanSql.startsWith('SELECT ch.*, c.name as customer_name, c.business_name')) {
    const id = parseInt(params[0], 10);
    const ch = db.challans.find(c => c.id === id);
    if (ch) {
      const c = db.customers.find(cust => cust.id === ch.customer_id);
      const u = db.users.find(usr => usr.id === ch.created_by);
      const items = db.challan_items.filter(item => item.challan_id === ch.id);
      const value = items.reduce((acc, item) => acc + (item.quantity * parseFloat(item.price_at_sale)), 0);

      const detailed = {
        ...ch,
        customer_name: c ? c.name : 'Unknown Customer',
        customer_email: c ? c.email : 'N/A',
        customer_mobile: c ? c.mobile : 'N/A',
        customer_business: c ? c.business_name : 'N/A',
        customer_address: c ? c.address : 'N/A',
        customer_gst: c ? c.gst_number : '',
        created_by_user: u ? u.username : 'System',
        total_value: value
      };
      return { rows: [detailed], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (cleanSql.startsWith('SELECT ci.*, p.name as current_product_name, p.sku as current_sku FROM challan_items')) {
    const challanId = parseInt(params[0], 10);
    const items = db.challan_items.filter(item => item.challan_id === challanId);
    const enriched = items.map(item => {
      const p = db.products.find(prod => prod.id === item.product_id);
      return {
        ...item,
        current_product_name: p ? p.name : 'Deleted Product Reference',
        current_sku: p ? p.sku : 'N/A'
      };
    });
    return { rows: enriched, rowCount: enriched.length };
  }

  if (cleanSql.startsWith('INSERT INTO challans')) {
    const nextId = db.challans.reduce((max, c) => Math.max(max, c.id), 0) + 1;
    const newChallan = {
      id: nextId,
      challan_number: params[0],
      customer_id: params[1],
      total_quantity: params[2],
      status: params[3],
      created_by: params[4],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.challans.push(newChallan);
    writeDb(db);
    return { rows: [newChallan], rowCount: 1 };
  }

  if (cleanSql.startsWith('INSERT INTO challan_items')) {
    const nextId = db.challan_items.reduce((max, i) => Math.max(max, i.id), 0) + 1;
    const newItem = {
      id: nextId,
      challan_id: params[0],
      product_id: params[1],
      quantity: params[2],
      price_at_sale: params[3].toString(),
      product_snapshot: params[4],
      created_at: new Date().toISOString()
    };
    db.challan_items.push(newItem);
    writeDb(db);
    return { rows: [newItem], rowCount: 1 };
  }

  if (cleanSql.startsWith('UPDATE challans SET status = $1')) {
    const id = parseInt(params[1], 10);
    const idx = db.challans.findIndex(c => c.id === id);
    if (idx !== -1) {
      db.challans[idx].status = params[0];
      db.challans[idx].updated_at = new Date().toISOString();
      
      const ch = db.challans[idx];
      const c = db.customers.find(cust => cust.id === ch.customer_id);
      const u = db.users.find(usr => usr.id === ch.created_by);
      const items = db.challan_items.filter(item => item.challan_id === ch.id);
      const value = items.reduce((acc, item) => acc + (item.quantity * parseFloat(item.price_at_sale)), 0);

      const detailed = {
        ...ch,
        customer_name: c ? c.name : 'Unknown Customer',
        customer_email: c ? c.email : 'N/A',
        customer_mobile: c ? c.mobile : 'N/A',
        customer_business: c ? c.business_name : 'N/A',
        customer_address: c ? c.address : 'N/A',
        customer_gst: c ? c.gst_number : '',
        created_by_user: u ? u.username : 'System',
        total_value: value
      };

      writeDb(db);
      return { rows: [detailed], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  console.warn('Unhandled SQL query execution falling back to empty rowset:', cleanSql);
  return { rows: [], rowCount: 0 };
};
