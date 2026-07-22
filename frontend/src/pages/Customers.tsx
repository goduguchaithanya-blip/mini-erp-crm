import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { 
  Plus, 
  Search, 
  Eye, 
  Edit3, 
  Trash2, 
  MessageSquare, 
  X, 
  ChevronLeft, 
  ChevronRight 
} from 'lucide-react';

interface Customer {
  id: number;
  name: string;
  mobile: string;
  email: string;
  business_name: string;
  gst_number: string | null;
  customer_type: 'Retail' | 'Wholesale' | 'Distributor';
  address: string;
  status: 'Lead' | 'Active' | 'Inactive';
  follow_up_date: string | null;
  notes: string;
  created_at: string;
}

interface RecentChallan {
  id: number;
  challan_number: string;
  total_quantity: number;
  status: string;
  created_at: string;
}

export const Customers: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modals visibility states
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);

  // Selected customer for details, editing or follow-up notes
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [recentChallans, setRecentChallans] = useState<RecentChallan[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Form states for Add/Edit Customer
  const [formName, setFormName] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formBusiness, setFormBusiness] = useState('');
  const [formGst, setFormGst] = useState('');
  const [formType, setFormType] = useState<'Retail' | 'Wholesale' | 'Distributor'>('Retail');
  const [formAddress, setFormAddress] = useState('');
  const [formStatus, setFormStatus] = useState<'Lead' | 'Active' | 'Inactive'>('Lead');
  const [formFollowUp, setFormFollowUp] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Form states for Follow-up
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');

  // Fetch customers list
  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/customers', {
        params: {
          page,
          search,
          status: statusFilter,
          type: typeFilter
        }
      });
      setCustomers(res.data.customers);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to fetch customer list.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter, showToast]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Fetch details including history
  const fetchCustomerDetails = async (id: number) => {
    setDetailsLoading(true);
    try {
      const res = await axios.get(`/api/customers/${id}`);
      setSelectedCustomer(res.data.customer);
      setRecentChallans(res.data.recentChallans);
      setShowDetailsModal(true);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to load details.', 'error');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setSelectedCustomerId(null);
    setFormName('');
    setFormMobile('');
    setFormEmail('');
    setFormBusiness('');
    setFormGst('');
    setFormType('Retail');
    setFormAddress('');
    setFormStatus('Lead');
    setFormFollowUp('');
    setFormNotes('');
    setShowAddEditModal(true);
  };

  const handleOpenEdit = (customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setFormName(customer.name);
    setFormMobile(customer.mobile);
    setFormEmail(customer.email);
    setFormBusiness(customer.business_name);
    setFormGst(customer.gst_number || '');
    setFormType(customer.customer_type);
    setFormAddress(customer.address);
    setFormStatus(customer.status);
    setFormFollowUp(customer.follow_up_date ? new Date(customer.follow_up_date).toISOString().slice(0, 16) : '');
    setFormNotes(customer.notes || '');
    setShowAddEditModal(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: formName,
      mobile: formMobile,
      email: formEmail,
      business_name: formBusiness,
      gst_number: formGst,
      customer_type: formType,
      address: formAddress,
      status: formStatus,
      follow_up_date: formFollowUp || null,
      notes: formNotes
    };

    try {
      if (selectedCustomerId) {
        await axios.put(`/api/customers/${selectedCustomerId}`, payload);
        showToast('Customer information updated.', 'success');
      } else {
        await axios.post('/api/customers', payload);
        showToast('Customer record created successfully.', 'success');
      }
      setShowAddEditModal(false);
      fetchCustomers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save customer.', 'error');
    }
  };

  const handleDeleteCustomer = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this customer record?')) return;
    try {
      await axios.delete(`/api/customers/${id}`);
      showToast('Customer deleted successfully.', 'success');
      fetchCustomers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete customer.', 'error');
    }
  };

  const handleOpenFollowUp = (customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setFollowUpNote('');
    setFollowUpDate(customer.follow_up_date ? new Date(customer.follow_up_date).toISOString().slice(0, 16) : '');
    setShowFollowUpModal(true);
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) return;

    try {
      const res = await axios.post(`/api/customers/${selectedCustomerId}/notes`, {
        note: followUpNote,
        followUpDate: followUpDate || null
      });
      showToast('Follow-up activity recorded.', 'success');
      setShowFollowUpModal(false);
      
      // Update selected customer details if they are currently open
      if (showDetailsModal && selectedCustomer && selectedCustomer.id === selectedCustomerId) {
        setSelectedCustomer(res.data.customer);
      }
      fetchCustomers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to record follow-up.', 'error');
    }
  };

  return (
    <div>
      {/* Header and Controls */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="form-control"
            placeholder="Search by name, business, email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <select 
          value={statusFilter} 
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          style={{ width: '150px' }}
        >
          <option value="">All Statuses</option>
          <option value="Lead">Lead</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <select 
          value={typeFilter} 
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          style={{ width: '180px' }}
        >
          <option value="">All Types</option>
          <option value="Retail">Retail</option>
          <option value="Wholesale">Wholesale</option>
          <option value="Distributor">Distributor</option>
        </select>

        {hasRole(['Admin', 'Sales', 'Accounts']) && (
          <button onClick={handleOpenAdd} className="btn btn-primary" style={{ marginLeft: 'auto' }}>
            <Plus size={16} />
            <span>Add Customer</span>
          </button>
        )}
      </div>

      {/* Main Customers List */}
      <div className="glass-card">
        {loading ? (
          <div className="spinner-container">
            <div className="spinner" />
          </div>
        ) : customers.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
            No customer records matched your query.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Business Name</th>
                  <th>Contact Info</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Next Follow-up</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span style={{ fontWeight: 700 }}>{c.name}</span>
                    </td>
                    <td>{c.business_name}</td>
                    <td>
                      <div>{c.mobile}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.email}</div>
                    </td>
                    <td>
                      <span className={`badge ${c.customer_type.toLowerCase()}`}>{c.customer_type}</span>
                    </td>
                    <td>
                      <span className={`badge ${c.status.toLowerCase()}`}>{c.status}</span>
                    </td>
                    <td style={{ color: c.follow_up_date ? '#818cf8' : 'var(--text-muted)' }}>
                      {c.follow_up_date ? new Date(c.follow_up_date).toLocaleDateString() : 'None Scheduled'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button 
                          onClick={() => fetchCustomerDetails(c.id)} 
                          className="btn btn-secondary btn-sm"
                          title="View Details"
                          disabled={detailsLoading}
                        >
                          <Eye size={14} />
                        </button>
                        
                        {hasRole(['Admin', 'Sales', 'Accounts']) && (
                          <>
                            <button 
                              onClick={() => handleOpenFollowUp(c)} 
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#fbbf24', borderColor: 'rgba(245, 158, 11, 0.2)' }}
                              title="Add Follow-up Note"
                            >
                              <MessageSquare size={14} />
                            </button>
                            <button 
                              onClick={() => handleOpenEdit(c)} 
                              className="btn btn-secondary btn-sm"
                              title="Edit Customer"
                            >
                              <Edit3 size={14} />
                            </button>
                          </>
                        )}

                        {hasRole(['Admin']) && (
                          <button 
                            onClick={() => handleDeleteCustomer(c.id)} 
                            className="btn btn-danger btn-sm"
                            title="Delete Record"
                          >
                            <Trash2 size={14} />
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

        {/* Pagination Controls */}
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
         MODAL 1: ADD/EDIT CUSTOMER
         ========================================== */}
      {showAddEditModal && (
        <div className="modal-overlay">
          <div className="glass-card modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                {selectedCustomerId ? 'Edit CRM Customer Details' : 'Add New CRM Customer'}
              </h2>
              <button onClick={() => setShowAddEditModal(false)} className="modal-close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Business Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formBusiness}
                    onChange={(e) => setFormBusiness(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Mobile Number *</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>GST Number (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formGst}
                    placeholder="e.g. 27AAAAA1111A1Z1"
                    onChange={(e) => setFormGst(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Customer Type *</label>
                  <select 
                    value={formType} 
                    onChange={(e) => setFormType(e.target.value as any)}
                  >
                    <option value="Retail">Retail</option>
                    <option value="Wholesale">Wholesale</option>
                    <option value="Distributor">Distributor</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Billing & Delivery Address *</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>CRM Lifecycle Status *</label>
                  <select 
                    value={formStatus} 
                    onChange={(e) => setFormStatus(e.target.value as any)}
                  >
                    <option value="Lead">Lead</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Initial Follow-up Date</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={formFollowUp}
                    onChange={(e) => setFormFollowUp(e.target.value)}
                  />
                </div>
              </div>

              {!selectedCustomerId && (
                <div className="form-group">
                  <label>Initial Onboarding Notes</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    placeholder="Add background notes on lead context..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button type="button" onClick={() => setShowAddEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {selectedCustomerId ? 'Update Record' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
         MODAL 2: CUSTOMER DETAILS VIEW
         ========================================== */}
      {showDetailsModal && selectedCustomer && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '750px' }}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{selectedCustomer.name}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{selectedCustomer.business_name}</p>
              </div>
              <button onClick={() => setShowDetailsModal(false)} className="modal-close">
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
              <div>
                <h3 style={{ fontSize: '0.9rem', borderBottom: '1px solid var(--border-glow)', paddingBottom: '6px', marginBottom: '12px' }}>
                  CRM Profile Detail
                </h3>
                <table style={{ width: '100%', fontSize: '0.85rem', borderSpacing: '0 10px' }}>
                  <tbody>
                    <tr>
                      <td style={{ color: 'var(--text-secondary)', width: '120px' }}>Customer Type:</td>
                      <td><span className={`badge ${selectedCustomer.customer_type.toLowerCase()}`}>{selectedCustomer.customer_type}</span></td>
                    </tr>
                    <tr>
                      <td style={{ color: 'var(--text-secondary)' }}>Status:</td>
                      <td><span className={`badge ${selectedCustomer.status.toLowerCase()}`}>{selectedCustomer.status}</span></td>
                    </tr>
                    <tr>
                      <td style={{ color: 'var(--text-secondary)' }}>GSTIN:</td>
                      <td><code>{selectedCustomer.gst_number || 'N/A'}</code></td>
                    </tr>
                    <tr>
                      <td style={{ color: 'var(--text-secondary)' }}>Address:</td>
                      <td style={{ whiteSpace: 'pre-line' }}>{selectedCustomer.address}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <h3 style={{ fontSize: '0.9rem', borderBottom: '1px solid var(--border-glow)', paddingBottom: '6px', marginBottom: '12px' }}>
                  Contact Information
                </h3>
                <table style={{ width: '100%', fontSize: '0.85rem', borderSpacing: '0 10px' }}>
                  <tbody>
                    <tr>
                      <td style={{ color: 'var(--text-secondary)', width: '120px' }}>Mobile:</td>
                      <td>{selectedCustomer.mobile}</td>
                    </tr>
                    <tr>
                      <td style={{ color: 'var(--text-secondary)' }}>Email:</td>
                      <td>{selectedCustomer.email}</td>
                    </tr>
                    <tr>
                      <td style={{ color: 'var(--text-secondary)' }}>Next Follow-up:</td>
                      <td style={{ color: '#818cf8', fontWeight: 600 }}>
                        {selectedCustomer.follow_up_date ? new Date(selectedCustomer.follow_up_date).toLocaleString() : 'None Scheduled'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Challans History */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '0.9rem', borderBottom: '1px solid var(--border-glow)', paddingBottom: '6px', marginBottom: '12px' }}>
                Recent Sales Transactions
              </h3>
              {recentChallans.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No historical challan records associated.</p>
              ) : (
                <div className="table-wrapper">
                  <table className="custom-table" style={{ fontSize: '0.8rem' }}>
                    <thead>
                      <tr>
                        <th>Challan Number</th>
                        <th>Total Items</th>
                        <th>Status</th>
                        <th>Created Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentChallans.map((ch) => (
                        <tr key={ch.id}>
                          <td style={{ fontWeight: 600 }}>{ch.challan_number}</td>
                          <td>{ch.total_quantity} units</td>
                          <td><span className={`badge ${ch.status.toLowerCase()}`}>{ch.status}</span></td>
                          <td>{new Date(ch.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Follow up log details */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-glow)', paddingBottom: '6px', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '0.9rem' }}>Follow-up Engagements & Notes History</h3>
                {hasRole(['Admin', 'Sales', 'Accounts']) && (
                  <button 
                    onClick={() => { setShowDetailsModal(false); handleOpenFollowUp(selectedCustomer); }} 
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                  >
                    <Plus size={12} />
                    <span>Add Note</span>
                  </button>
                )}
              </div>
              <div style={{ 
                maxHeight: '180px', 
                overflowY: 'auto', 
                background: 'rgba(0, 0, 0, 0.15)', 
                padding: '12px', 
                borderRadius: '8px', 
                fontSize: '0.85rem', 
                whiteSpace: 'pre-line',
                color: 'var(--text-primary)'
              }}>
                {selectedCustomer.notes || 'No notes have been logged for this customer yet.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
         MODAL 3: ADD FOLLOW-UP NOTE
         ========================================== */}
      {showFollowUpModal && (
        <div className="modal-overlay">
          <div className="glass-card modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Record CRM Follow-up Activity</h2>
              <button onClick={() => setShowFollowUpModal(false)} className="modal-close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFollowUp}>
              <div className="form-group">
                <label>Follow-up Notes / Discussion Details *</label>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Summarize the client discussion, pricing agreements, next steps, etc."
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Schedule Next Engagement Date (Optional)</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button type="button" onClick={() => setShowFollowUpModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Activity Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default Customers;
