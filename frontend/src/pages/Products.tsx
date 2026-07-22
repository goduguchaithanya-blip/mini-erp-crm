import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  AlertTriangle, 
  Image as ImageIcon,
  History
} from 'lucide-react';

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  unit_price: string;
  current_stock: number;
  minimum_stock_alert: number;
  warehouse_location: string;
  image_url: string | null;
  created_at: string;
}

interface StockLog {
  id: number;
  quantity_changed: number;
  movement_type: 'IN' | 'OUT';
  reason: string;
  created_at: string;
  created_by_user: string | null;
}

export const Products: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [alertOnlyFilter, setAlertOnlyFilter] = useState(false);

  // Modal display states
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  // Selected details
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Form states
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('0');
  const [formMinAlert, setFormMinAlert] = useState('10');
  const [formLocation, setFormLocation] = useState('');
  const [formImageFile, setFormImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/products', {
        params: {
          page,
          search,
          category: categoryFilter,
          alertOnly: alertOnlyFilter ? 'true' : 'false'
        }
      });
      setProducts(res.data.products);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to fetch products.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, alertOnlyFilter, showToast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleOpenAdd = () => {
    setSelectedProductId(null);
    setFormName('');
    setFormSku('');
    setFormCategory('');
    setFormPrice('');
    setFormStock('0');
    setFormMinAlert('10');
    setFormLocation('');
    setFormImageFile(null);
    setImagePreview(null);
    setShowAddEditModal(true);
  };

  const handleOpenEdit = (product: Product) => {
    setSelectedProductId(product.id);
    setFormName(product.name);
    setFormSku(product.sku);
    setFormCategory(product.category);
    setFormPrice(product.unit_price);
    setFormStock(product.current_stock.toString());
    setFormMinAlert(product.minimum_stock_alert.toString());
    setFormLocation(product.warehouse_location);
    setFormImageFile(null);
    setImagePreview(product.image_url ? product.image_url : null);
    setShowAddEditModal(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    // Must submit using FormData for image upload
    const formData = new FormData();
    formData.append('name', formName);
    formData.append('sku', formSku);
    formData.append('category', formCategory);
    formData.append('unit_price', formPrice);
    formData.append('current_stock', formStock);
    formData.append('minimum_stock_alert', formMinAlert);
    formData.append('warehouse_location', formLocation);
    if (formImageFile) {
      formData.append('image', formImageFile);
    }

    try {
      if (selectedProductId) {
        await axios.put(`/api/products/${selectedProductId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        showToast('Product updated successfully.', 'success');
      } else {
        await axios.post('/api/products', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        showToast('Product added successfully.', 'success');
      }
      setShowAddEditModal(false);
      fetchProducts();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save product.', 'error');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!window.confirm('Are you sure you want to permanently delete this product?')) return;
    try {
      await axios.delete(`/api/products/${id}`);
      showToast('Product deleted.', 'success');
      fetchProducts();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete product.', 'error');
    }
  };

  const fetchStockLogs = async (product: Product) => {
    setLogsLoading(true);
    setSelectedProduct(product);
    try {
      const res = await axios.get(`/api/products/${product.id}/stock-logs`);
      setStockLogs(res.data.logs);
      setShowLogsModal(true);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to load stock movement history.', 'error');
    } finally {
      setLogsLoading(false);
    }
  };

  return (
    <div>
      {/* Filters & Actions Header */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="form-control"
            placeholder="Search by name, SKU..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <select 
          value={categoryFilter} 
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          style={{ width: '180px' }}
        >
          <option value="">All Categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Networking">Networking</option>
          <option value="Furniture">Furniture</option>
          <option value="Stationery">Stationery</option>
          <option value="Tools">Tools</option>
          <option value="Apparel">Apparel</option>
        </select>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          <input
            type="checkbox"
            checked={alertOnlyFilter}
            onChange={(e) => { setAlertOnlyFilter(e.target.checked); setPage(1); }}
            style={{ width: 'auto', cursor: 'pointer' }}
          />
          <AlertTriangle size={16} style={{ color: 'var(--warning)' }} />
          <span>Low Stock Alerts Only</span>
        </label>

        {hasRole(['Admin', 'Warehouse']) && (
          <button onClick={handleOpenAdd} className="btn btn-primary" style={{ marginLeft: 'auto' }}>
            <Plus size={16} />
            <span>Add Product</span>
          </button>
        )}
      </div>

      {/* Products list grid */}
      <div className="glass-card">
        {loading ? (
          <div className="spinner-container">
            <div className="spinner" />
          </div>
        ) : products.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
            No products found matching the criteria.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Image</th>
                  <th>SKU</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Unit Price</th>
                  <th>Current Stock</th>
                  <th>Alert Level</th>
                  <th>Warehouse Loc</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const isLowStock = p.current_stock <= p.minimum_stock_alert;
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="upload-preview-box" style={{ width: '40px', height: '40px', borderRadius: '4px', border: '1px solid var(--border-glow)' }}>
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.name} />
                          ) : (
                            <ImageIcon size={18} style={{ color: 'var(--text-muted)' }} />
                          )}
                        </div>
                      </td>
                      <td><code>{p.sku}</code></td>
                      <td style={{ fontWeight: 700 }}>{p.name}</td>
                      <td>{p.category}</td>
                      <td style={{ fontWeight: 600 }}>${parseFloat(p.unit_price).toFixed(2)}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 700, color: isLowStock ? 'var(--error)' : 'var(--success)' }}>
                            {p.current_stock}
                          </span>
                          {isLowStock && (
                            <span title="Low stock level alert!" style={{ display: 'inline-flex' }}>
                              <AlertTriangle size={14} style={{ color: 'var(--error)' }} />
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{p.minimum_stock_alert} units</td>
                      <td>{p.warehouse_location}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => fetchStockLogs(p)}
                            className="btn btn-secondary btn-sm"
                            title="Audit Stock Logs"
                            style={{ color: '#fbbf24', borderColor: 'rgba(245, 158, 11, 0.2)' }}
                            disabled={logsLoading}
                          >
                            <History size={14} />
                          </button>

                          {hasRole(['Admin', 'Warehouse']) && (
                            <button
                              onClick={() => handleOpenEdit(p)}
                              className="btn btn-secondary btn-sm"
                              title="Edit Details"
                            >
                              <Edit3 size={14} />
                            </button>
                          )}

                          {hasRole(['Admin']) && (
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="btn btn-danger btn-sm"
                              title="Delete Product"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="pagination-controls">
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages}
            </span>
            <div className="pagination-pages">
              <button 
                onClick={() => setPage(p => Math.max(p - 1, 1))} 
                disabled={page === 1}
                className="pagination-btn"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setPage(i + 1)}
                  className={`pagination-btn ${page === i + 1 ? 'active' : ''}`}
                >
                  {i + 1}
                </button>
              ))}
              <button 
                onClick={() => setPage(p => Math.min(p + 1, totalPages))} 
                disabled={page === totalPages}
                className="pagination-btn"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ==========================================
         MODAL 1: ADD / EDIT PRODUCT
         ========================================== */}
      {showAddEditModal && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '580px' }}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                {selectedProductId ? 'Edit Product Catalog Details' : 'Add New Inventory Product'}
              </h2>
              <button onClick={() => setShowAddEditModal(false)} className="modal-close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="form-group" style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '24px' }}>
                <div className="upload-preview-box" style={{ width: '80px', height: '80px' }}>
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" />
                  ) : (
                    <ImageIcon size={28} style={{ color: 'var(--text-muted)' }} />
                  )}
                </div>
                <div>
                  <label htmlFor="imageFile" style={{ cursor: 'pointer', display: 'inline-block' }} className="btn btn-secondary btn-sm">
                    Upload Catalog Image
                  </label>
                  <input
                    id="imageFile"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                    Supported format: jpg, png, webp. Max file size: 2MB.
                  </p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Product Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>SKU Code *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formSku}
                    placeholder="e.g. ELEC-LEDTV-55"
                    onChange={(e) => setFormSku(e.target.value)}
                    required
                    style={{ textTransform: 'uppercase' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Category *</label>
                  <select 
                    value={formCategory} 
                    onChange={(e) => setFormCategory(e.target.value)}
                    required
                  >
                    <option value="">Select Category</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Networking">Networking</option>
                    <option value="Furniture">Furniture</option>
                    <option value="Stationery">Stationery</option>
                    <option value="Tools">Tools</option>
                    <option value="Apparel">Apparel</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Unit Selling Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Current Available Stock *</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Minimum Stock Alert Level *</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={formMinAlert}
                    onChange={(e) => setFormMinAlert(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Warehouse Storage Location *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Aisle A-12, Shelf 3"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button type="button" onClick={() => setShowAddEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {selectedProductId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
         MODAL 2: STOCK MOVEMENT HISTORY AUDIT LOGS
         ========================================== */}
      {showLogsModal && selectedProduct && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Inventory Stock Log Audit</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {selectedProduct.name} (SKU: <code>{selectedProduct.sku}</code>)
                </p>
              </div>
              <button onClick={() => setShowLogsModal(false)} className="modal-close">
                <X size={20} />
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Current Stock Level: </span>
              <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--success)' }}>
                {selectedProduct.current_stock} units
              </span>
            </div>

            <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
              {stockLogs.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px', fontSize: '0.9rem' }}>
                  No historical stock logs exist for this product.
                </p>
              ) : (
                <div className="table-wrapper" style={{ margin: 0 }}>
                  <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Type</th>
                        <th>Qty Changed</th>
                        <th>Adjusted Reason</th>
                        <th>Operator</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockLogs.map((log) => (
                        <tr key={log.id}>
                          <td>{new Date(log.created_at).toLocaleString()}</td>
                          <td>
                            <span className={`badge ${log.movement_type.toLowerCase()}`}>
                              {log.movement_type}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{log.quantity_changed} units</td>
                          <td>{log.reason}</td>
                          <td>{log.created_by_user || 'System'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button onClick={() => setShowLogsModal(false)} className="btn btn-secondary">
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Products;
