import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { jsPDF } from 'jspdf';
import { 
  Plus, 
  Search, 
  Eye, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Trash2, 
  CheckCircle,
  XCircle
} from 'lucide-react';

interface Challan {
  id: number;
  challan_number: string;
  customer_id: number;
  total_quantity: number;
  status: 'Draft' | 'Confirmed' | 'Cancelled';
  created_by: number;
  created_at: string;
  customer_name: string;
  customer_business: string;
  total_value: number;
  created_by_user: string;
  customer_email?: string;
  customer_mobile?: string;
  customer_address?: string;
  customer_gst?: string;
}

interface ChallanItem {
  id: number;
  challan_id: number;
  product_id: number | null;
  quantity: number;
  price_at_sale: string;
  product_snapshot: {
    id: number;
    name: string;
    sku: string;
    category: string;
    unit_price: number;
    warehouse_location: string;
    image_url: string | null;
  };
  current_product_name?: string;
  current_sku?: string;
}

interface CustomerOption {
  id: number;
  name: string;
  business_name: string;
  status: string;
}

interface ProductOption {
  id: number;
  name: string;
  sku: string;
  current_stock: number;
  unit_price: string;
}

interface BuilderItem {
  productId: number;
  quantity: number;
  unitPrice: number;
  availableStock: number;
  sku: string;
  name: string;
}

export const Challans: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();

  const [challans, setChallans] = useState<Challan[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // View States
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showBuilderModal, setShowBuilderModal] = useState(false);

  // Selected details
  const [selectedChallan, setSelectedChallan] = useState<Challan | null>(null);
  const [challanItems, setChallanItems] = useState<ChallanItem[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Selector Catalog options (for Builder)
  const [customersCatalog, setCustomersCatalog] = useState<CustomerOption[]>([]);
  const [productsCatalog, setProductsCatalog] = useState<ProductOption[]>([]);

  // Builder form states
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [builderStatus, setBuilderStatus] = useState<'Draft' | 'Confirmed'>('Draft');
  const [builderItems, setBuilderItems] = useState<BuilderItem[]>([
    { productId: 0, quantity: 1, unitPrice: 0, availableStock: 0, sku: '', name: '' }
  ]);

  // Fetch challans list
  const fetchChallans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/challans', {
        params: { page, search, status: statusFilter }
      });
      setChallans(res.data.challans);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to fetch sales challans.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, showToast]);

  useEffect(() => {
    fetchChallans();
  }, [fetchChallans]);

  // Load Catalogs for creating challan
  const loadBuilderCatalogs = async () => {
    try {
      const [custRes, prodRes] = await Promise.all([
        axios.get('/api/customers?limit=100&status=Active'),
        axios.get('/api/products?limit=100')
      ]);
      setCustomersCatalog(custRes.data.customers);
      setProductsCatalog(prodRes.data.products);
    } catch (err) {
      showToast('Failed to load customers or products catalog.', 'error');
    }
  };

  const handleOpenBuilder = () => {
    loadBuilderCatalogs();
    setSelectedCustomerId('');
    setBuilderStatus('Draft');
    setBuilderItems([{ productId: 0, quantity: 1, unitPrice: 0, availableStock: 0, sku: '', name: '' }]);
    setShowBuilderModal(true);
  };

  const handleFetchChallanDetails = async (id: number) => {
    setDetailsLoading(true);
    try {
      const res = await axios.get(`/api/challans/${id}`);
      setSelectedChallan(res.data.challan);
      setChallanItems(res.data.items);
      setShowDetailsModal(true);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to load details.', 'error');
    } finally {
      setDetailsLoading(false);
    }
  };

  // Add Item row in Builder
  const addBuilderRow = () => {
    setBuilderItems([...builderItems, { productId: 0, quantity: 1, unitPrice: 0, availableStock: 0, sku: '', name: '' }]);
  };

  // Remove Item row in Builder
  const removeBuilderRow = (index: number) => {
    if (builderItems.length === 1) return;
    setBuilderItems(builderItems.filter((_, i) => i !== index));
  };

  // Handle Product change in builder row
  const handleBuilderProductChange = (index: number, prodId: number) => {
    const matched = productsCatalog.find(p => p.id === prodId);
    const updated = [...builderItems];
    
    if (matched) {
      updated[index] = {
        productId: prodId,
        quantity: updated[index].quantity,
        unitPrice: parseFloat(matched.unit_price),
        availableStock: matched.current_stock,
        sku: matched.sku,
        name: matched.name
      };
    } else {
      updated[index] = { productId: 0, quantity: 1, unitPrice: 0, availableStock: 0, sku: '', name: '' };
    }
    setBuilderItems(updated);
  };

  // Handle Quantity change in builder row
  const handleBuilderQtyChange = (index: number, qty: number) => {
    const updated = [...builderItems];
    updated[index].quantity = Math.max(1, qty);
    setBuilderItems(updated);
  };

  // Calculate totals
  const getBuilderTotals = () => {
    let totalQty = 0;
    let totalVal = 0;
    builderItems.forEach(item => {
      if (item.productId > 0) {
        totalQty += item.quantity;
        totalVal += (item.quantity * item.unitPrice);
      }
    });
    return { totalQty, totalVal };
  };

  const handleSaveChallan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      showToast('Please select a customer.', 'error');
      return;
    }

    const items = builderItems
      .filter(item => item.productId > 0)
      .map(item => ({
        productId: item.productId,
        quantity: item.quantity
      }));

    if (items.length === 0) {
      showToast('Please add at least one product item.', 'error');
      return;
    }

    // Check stock warning locally if status is Confirmed
    if (builderStatus === 'Confirmed') {
      const outOfStock = builderItems.find(item => item.productId > 0 && item.quantity > item.availableStock);
      if (outOfStock) {
        showToast(`Insufficient stock for "${outOfStock.name}". Available: ${outOfStock.availableStock}.`, 'error');
        return;
      }
    }

    try {
      const payload = {
        customerId: parseInt(selectedCustomerId, 10),
        status: builderStatus,
        items
      };

      await axios.post('/api/challans', payload);
      showToast('Sales Challan created successfully.', 'success');
      setShowBuilderModal(false);
      fetchChallans();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create challan.', 'error');
    }
  };

  const handleUpdateStatus = async (id: number, status: 'Confirmed' | 'Cancelled') => {
    if (!window.confirm(`Are you sure you want to change status to "${status}"?`)) return;

    try {
      const res = await axios.put(`/api/challans/${id}/status`, { status });
      showToast(res.data.message, 'success');
      
      // Update selected details if currently open
      if (showDetailsModal && selectedChallan && selectedChallan.id === id) {
        setSelectedChallan(res.data.challan);
      }
      fetchChallans();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update challan status.', 'error');
    }
  };

  // Client side Invoice PDF export
  const handleExportPDF = (challan: Challan, items: ChallanItem[]) => {
    try {
      const doc = new jsPDF();
      
      // Header
      doc.setFontSize(22);
      doc.setTextColor(30, 41, 59); // Slate-800
      doc.text('SALES CHALLAN INVOICE', 14, 25);
      
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Challan Ref: ${challan.challan_number}`, 14, 33);
      doc.text(`Created Date: ${new Date(challan.created_at).toLocaleString()}`, 14, 39);
      doc.text(`Status: ${challan.status.toUpperCase()}`, 14, 45);
      doc.text(`Prepared By: ${challan.created_by_user || 'System'}`, 14, 51);

      // Customer section
      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);
      doc.text('Customer Billing Info:', 14, 65);
      
      doc.setFontSize(10);
      doc.setTextColor(80, 80, 80);
      doc.text(`Name: ${challan.customer_name}`, 14, 71);
      doc.text(`Company: ${challan.customer_business}`, 14, 77);
      doc.text(`Mobile: ${challan.customer_mobile || 'N/A'}`, 14, 83);
      doc.text(`Email: ${challan.customer_email || 'N/A'}`, 14, 89);
      doc.text(`Address: ${challan.customer_address || 'N/A'}`, 14, 95);
      if (challan.customer_gst) {
        doc.text(`GSTIN: ${challan.customer_gst}`, 14, 101);
      }

      // Divider line
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.line(14, 108, 196, 108);

      // Items Table Header
      let y = 115;
      doc.setFillColor(241, 245, 249); // slate-100
      doc.rect(14, y, 182, 8, 'F');
      
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105); // slate-600
      doc.text('Product Description', 16, y + 6);
      doc.text('SKU', 85, y + 6);
      doc.text('Price ($)', 125, y + 6);
      doc.text('Quantity', 155, y + 6);
      doc.text('Total ($)', 178, y + 6);
      
      y += 8;
      let grandTotalValue = 0;

      items.forEach((item) => {
        const snap = item.product_snapshot || {};
        const name = snap.name || item.current_product_name || 'Deleted Product Reference';
        const sku = snap.sku || item.current_sku || 'N/A';
        const price = parseFloat(item.price_at_sale);
        const qty = item.quantity;
        const total = price * qty;
        grandTotalValue += total;

        doc.line(14, y, 196, y);
        
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(name.length > 38 ? name.substring(0, 35) + '...' : name, 16, y + 6);
        doc.text(sku, 85, y + 6);
        doc.text(`$${price.toFixed(2)}`, 125, y + 6);
        doc.text(qty.toString() + ' units', 155, y + 6);
        doc.text(`$${total.toFixed(2)}`, 178, y + 6);

        y += 8;
      });

      doc.line(14, y, 196, y);

      y += 12;
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text(`Total Dispatched: ${challan.total_quantity} items`, 14, y);
      
      doc.setFontSize(12);
      doc.setTextColor(79, 70, 229); // primary indigo
      doc.text(`Invoice Grand Total: $${grandTotalValue.toFixed(2)}`, 130, y);

      doc.save(`Invoice_${challan.challan_number}.pdf`);
      showToast(`Invoice PDF exported for ${challan.challan_number}.`, 'success');
    } catch (err) {
      showToast('Failed to export PDF invoice.', 'error');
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
            placeholder="Search by challan ref, customer name..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <select 
          value={statusFilter} 
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          style={{ width: '180px' }}
        >
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Cancelled">Cancelled</option>
        </select>

        {hasRole(['Admin', 'Sales']) && (
          <button onClick={handleOpenBuilder} className="btn btn-primary" style={{ marginLeft: 'auto' }}>
            <Plus size={16} />
            <span>Create Sales Challan</span>
          </button>
        )}
      </div>

      {/* Challans List Table */}
      <div className="glass-card">
        {loading ? (
          <div className="spinner-container">
            <div className="spinner" />
          </div>
        ) : challans.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
            No sales challans found.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Challan Number</th>
                  <th>Customer / Company</th>
                  <th>Total Qty</th>
                  <th>Invoice Value</th>
                  <th>Status</th>
                  <th>Created Date</th>
                  <th>Created By</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {challans.map((ch) => (
                  <tr key={ch.id}>
                    <td>
                      <span style={{ fontWeight: 700 }}>{ch.challan_number}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{ch.customer_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{ch.customer_business}</div>
                    </td>
                    <td>{ch.total_quantity} units</td>
                    <td style={{ fontWeight: 600 }}>${parseFloat(ch.total_value as any || 0).toFixed(2)}</td>
                    <td>
                      <span className={`badge ${ch.status.toLowerCase()}`}>{ch.status}</span>
                    </td>
                    <td>{new Date(ch.created_at).toLocaleDateString()}</td>
                    <td>{ch.created_by_user}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleFetchChallanDetails(ch.id)}
                          className="btn btn-secondary btn-sm"
                          title="Open Details & PDF Export"
                          disabled={detailsLoading}
                        >
                          <Eye size={14} />
                        </button>

                        {ch.status === 'Draft' && hasRole(['Admin', 'Sales', 'Accounts']) && (
                          <button
                            onClick={() => handleUpdateStatus(ch.id, 'Confirmed')}
                            className="btn btn-secondary btn-sm"
                            style={{ color: 'var(--success)', borderColor: 'rgba(16, 185, 129, 0.2)' }}
                            title="Confirm Challan (Reduces Stock)"
                          >
                            <CheckCircle size={14} />
                          </button>
                        )}

                        {ch.status === 'Confirmed' && hasRole(['Admin', 'Sales', 'Accounts']) && (
                          <button
                            onClick={() => handleUpdateStatus(ch.id, 'Cancelled')}
                            className="btn btn-danger btn-sm"
                            title="Cancel Challan (Restores Stock)"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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
         MODAL 1: INTERACTIVE CHALLAN BUILDER
         ========================================== */}
      {showBuilderModal && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '850px' }}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Create Sales Dispatch Challan</h2>
              <button onClick={() => setShowBuilderModal(false)} className="modal-close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveChallan}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div className="form-group">
                  <label>Select Active Customer *</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    required
                  >
                    <option value="">Choose customer...</option>
                    {customersCatalog.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.business_name})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Initial Challan Status *</label>
                  <select
                    value={builderStatus}
                    onChange={(e) => setBuilderStatus(e.target.value as any)}
                  >
                    <option value="Draft">Draft (Save & Edit Later, Stock Intact)</option>
                    <option value="Confirmed">Confirmed (Dispatch Immediately, Decrements Stock)</option>
                  </select>
                </div>
              </div>

              {/* Items Section */}
              <h3 style={{ fontSize: '0.9rem', marginBottom: '12px', borderBottom: '1px solid var(--border-glow)', paddingBottom: '6px' }}>
                Dispatch Items
              </h3>
              
              <div style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {builderItems.map((item, index) => (
                  <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 80px 100px 100px 40px', gap: '12px', alignItems: 'center' }}>
                    
                    {/* Select Product */}
                    <div>
                      <select
                        value={item.productId}
                        onChange={(e) => handleBuilderProductChange(index, parseInt(e.target.value, 10))}
                        required
                      >
                        <option value="0">Choose product...</option>
                        {productsCatalog.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (SKU: {p.sku})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quantity */}
                    <div>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        value={item.quantity}
                        onChange={(e) => handleBuilderQtyChange(index, parseInt(e.target.value, 10))}
                        required
                        disabled={item.productId === 0}
                      />
                    </div>

                    {/* Stock Alert info */}
                    <div style={{ fontSize: '0.8rem', color: item.productId === 0 ? 'var(--text-muted)' : (item.quantity > item.availableStock ? 'var(--error)' : 'var(--success)') }}>
                      {item.productId > 0 ? (
                        <>Stock: {item.availableStock}</>
                      ) : (
                        <>Stock: -</>
                      )}
                    </div>

                    {/* Total Price preview */}
                    <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                      ${(item.quantity * item.unitPrice).toFixed(2)}
                    </div>

                    {/* Delete row */}
                    <div>
                      <button
                        type="button"
                        onClick={() => removeBuilderRow(index)}
                        className="btn btn-danger btn-sm"
                        style={{ padding: '6px' }}
                        disabled={builderItems.length === 1}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                  </div>
                ))}
              </div>

              <button type="button" onClick={addBuilderRow} className="btn btn-secondary btn-sm" style={{ marginBottom: '24px' }}>
                <Plus size={12} />
                <span>Add Item Line</span>
              </button>

              {/* Totals & Submit */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '20px', alignItems: 'end' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <p>Stock will only be verified and updated on saving in <b>Confirmed</b> status.</p>
                </div>
                <div className="item-totals glass-card" style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.15)' }}>
                  <div className="item-total-row">
                    <span>Total Quantity:</span>
                    <span style={{ fontWeight: 600 }}>{getBuilderTotals().totalQty} items</span>
                  </div>
                  <div className="item-total-row grand">
                    <span>Grand Total:</span>
                    <span>${getBuilderTotals().totalVal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" onClick={() => setShowBuilderModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Dispatch Challan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
         MODAL 2: CHALLAN DETAIL & INVOICE EXPORT
         ========================================== */}
      {showDetailsModal && selectedChallan && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '750px' }}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Challan Reference: {selectedChallan.challan_number}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Status: <span className={`badge ${selectedChallan.status.toLowerCase()}`}>{selectedChallan.status}</span>
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  onClick={() => handleExportPDF(selectedChallan, challanItems)}
                  className="btn btn-primary btn-sm"
                  title="Download Invoice PDF"
                >
                  <Download size={14} />
                  <span>Invoice PDF</span>
                </button>
                <button onClick={() => setShowDetailsModal(false)} className="modal-close" style={{ padding: '8px' }}>
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Customer Details info */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px', fontSize: '0.85rem' }}>
              <div>
                <h4 style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-glow)', paddingBottom: '4px', marginBottom: '8px' }}>
                  Customer Details
                </h4>
                <p style={{ fontWeight: 700 }}>{selectedChallan.customer_name}</p>
                <p>{selectedChallan.customer_business}</p>
                <p>GSTIN: <code>{selectedChallan.customer_gst || 'None'}</code></p>
              </div>
              <div>
                <h4 style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-glow)', paddingBottom: '4px', marginBottom: '8px' }}>
                  Delivery Details
                </h4>
                <p style={{ whiteSpace: 'pre-line' }}>{selectedChallan.customer_address}</p>
                <p style={{ marginTop: '8px' }}>Created Date: {new Date(selectedChallan.created_at).toLocaleString()}</p>
              </div>
            </div>

            {/* Items Table */}
            <div className="table-wrapper">
              <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>Product Snapshot</th>
                    <th>SKU Snapshot</th>
                    <th>Price at Dispatch</th>
                    <th>Quantity</th>
                    <th>Total Value</th>
                  </tr>
                </thead>
                <tbody>
                  {challanItems.map((item) => {
                    const snap = item.product_snapshot || {};
                    const prodName = snap.name || item.current_product_name || 'Deleted Product';
                    const prodSku = snap.sku || item.current_sku || 'N/A';
                    const unitPrice = parseFloat(item.price_at_sale);
                    const qty = item.quantity;
                    const rowValue = unitPrice * qty;

                    return (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 600 }}>{prodName}</td>
                        <td><code>{prodSku}</code></td>
                        <td>${unitPrice.toFixed(2)}</td>
                        <td>{qty} units</td>
                        <td style={{ fontWeight: 700 }}>${rowValue.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Challan Totals */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Handled by operator ID: {selectedChallan.created_by_user || selectedChallan.created_by}
              </span>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginRight: '16px' }}>
                  Total Items: {selectedChallan.total_quantity}
                </span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary-accent)' }}>
                  Grand Total: ${parseFloat(selectedChallan.total_value as any || 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Action transition guards */}
            {selectedChallan.status === 'Draft' && hasRole(['Admin', 'Sales', 'Accounts']) && (
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '1px solid var(--border-glow)', paddingTop: '20px', marginTop: '20px' }}>
                <button 
                  onClick={() => handleUpdateStatus(selectedChallan.id, 'Confirmed')}
                  className="btn btn-primary btn-sm"
                  style={{ background: 'var(--success-bg)', color: 'var(--success)', borderColor: 'rgba(16, 185, 129, 0.3)' }}
                >
                  Confirm Dispatch (Reduces Stock)
                </button>
              </div>
            )}

            {selectedChallan.status === 'Confirmed' && hasRole(['Admin', 'Sales', 'Accounts']) && (
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '1px solid var(--border-glow)', paddingTop: '20px', marginTop: '20px' }}>
                <button 
                  onClick={() => handleUpdateStatus(selectedChallan.id, 'Cancelled')}
                  className="btn btn-danger btn-sm"
                >
                  Cancel Challan (Restores Stock)
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};
export default Challans;
