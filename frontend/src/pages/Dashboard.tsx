import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import { 
  Users, 
  Package, 
  Layers, 
  FileSpreadsheet, 
  TrendingUp, 
  AlertTriangle, 
  Calendar, 
  History 
} from 'lucide-react';

interface SummaryMetrics {
  totalCustomers: number;
  totalProducts: number;
  totalStock: number;
  todayChallansCount: number;
  todayChallansValue: number;
}

interface LowStockProduct {
  id: number;
  name: string;
  sku: string;
  current_stock: number;
  minimum_stock_alert: number;
  warehouse_location: string;
}

interface FollowUpCustomer {
  id: number;
  name: string;
  business_name: string;
  mobile: string;
  email: string;
  status: string;
  follow_up_date: string;
  notes: string;
}

interface RecentStockLog {
  id: number;
  quantity_changed: number;
  movement_type: 'IN' | 'OUT';
  reason: string;
  created_at: string;
  product_name: string;
  product_sku: string;
  username: string;
}

interface RecentChallan {
  id: number;
  challan_number: string;
  total_quantity: number;
  status: 'Draft' | 'Confirmed' | 'Cancelled';
  created_at: string;
  customer_name: string;
  customer_business: string;
  total_value: number;
}

export const Dashboard: React.FC = () => {
  const { showToast } = useToast();
  const [metrics, setMetrics] = useState<SummaryMetrics | null>(null);
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpCustomer[]>([]);
  const [recentLogs, setRecentLogs] = useState<RecentStockLog[]>([]);
  const [recentChallans, setRecentChallans] = useState<RecentChallan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const res = await axios.get('/api/dashboard/summary');
        setMetrics(res.data.summary);
        setLowStock(res.data.lowStockProducts);
        setFollowUps(res.data.upcomingFollowUps);
        setRecentLogs(res.data.recentActivities.stockLogs);
        setRecentChallans(res.data.recentActivities.challans);
      } catch (err: any) {
        showToast(err.response?.data?.message || 'Failed to load dashboard metrics.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [showToast]);

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      {/* Metrics Row */}
      {metrics && (
        <div className="metrics-grid">
          <div className="glass-card metric-card primary">
            <div className="metric-info">
              <h3>Total Customers</h3>
              <div className="metric-value">{metrics.totalCustomers}</div>
            </div>
            <div className="metric-icon-box">
              <Users size={22} />
            </div>
          </div>

          <div className="glass-card metric-card success">
            <div className="metric-info">
              <h3>Total Products</h3>
              <div className="metric-value">{metrics.totalProducts}</div>
            </div>
            <div className="metric-icon-box">
              <Package size={22} />
            </div>
          </div>

          <div className="glass-card metric-card warning">
            <div className="metric-info">
              <h3>Total Stock Items</h3>
              <div className="metric-value">{metrics.totalStock}</div>
            </div>
            <div className="metric-icon-box">
              <Layers size={22} />
            </div>
          </div>

          <div className="glass-card metric-card" style={{ borderLeft: '4px solid #10B981' }}>
            <div className="metric-info">
              <h3>Today's Dispatches</h3>
              <div className="metric-value">{metrics.todayChallansCount}</div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Value: ${metrics.todayChallansValue.toFixed(2)}
              </span>
            </div>
            <div className="metric-icon-box" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10B981' }}>
              <FileSpreadsheet size={22} />
            </div>
          </div>
        </div>
      )}

      {/* Main Dashboard Section */}
      <div className="dashboard-grid">
        {/* Left Side: Alerts and CRM */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Low Stock Alerts */}
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <AlertTriangle size={20} style={{ color: 'var(--error)' }} />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Low Stock Warnings</h2>
            </div>
            {lowStock.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>All product stocks are at healthy levels.</p>
            ) : (
              <div className="table-wrapper">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Warehouse Loc</th>
                      <th>Stock</th>
                      <th>Alert Min</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStock.map((prod) => (
                      <tr key={prod.id}>
                        <td style={{ fontWeight: 600 }}>{prod.name}</td>
                        <td><code>{prod.sku}</code></td>
                        <td>{prod.warehouse_location}</td>
                        <td style={{ color: 'var(--error)', fontWeight: 700 }}>{prod.current_stock}</td>
                        <td>{prod.minimum_stock_alert}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* CRM Follow-ups */}
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <Calendar size={20} style={{ color: '#818cf8' }} />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Upcoming CRM Follow-ups</h2>
            </div>
            {followUps.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No pending CRM follow-up engagements scheduled.</p>
            ) : (
              <div className="table-wrapper">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Name / Business</th>
                      <th>Contact</th>
                      <th>Follow-up Date</th>
                      <th>Notes Summary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followUps.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{c.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.business_name}</div>
                        </td>
                        <td>
                          <div>{c.mobile}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.email}</div>
                        </td>
                        <td style={{ fontWeight: 500, color: '#818cf8' }}>
                          {new Date(c.follow_up_date).toLocaleDateString()}
                        </td>
                        <td style={{ fontSize: '0.8rem', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.notes}>
                          {c.notes || 'No notes added.'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Log Activities */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Recent Challans */}
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <TrendingUp size={20} style={{ color: '#34d399' }} />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Recent Sales Challans</h2>
            </div>
            {recentChallans.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No challan sales records generated yet.</p>
            ) : (
              <div className="activity-list">
                {recentChallans.map((ch) => (
                  <div className="activity-item" key={ch.id}>
                    <div className="activity-detail">
                      <span className="activity-title" style={{ fontWeight: 700 }}>{ch.challan_number}</span>
                      <span className="activity-meta">
                        Customer: {ch.customer_name} ({ch.customer_business})
                      </span>
                      <span className="activity-meta">
                        {new Date(ch.created_at).toLocaleString()}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                      <span className={`badge ${ch.status.toLowerCase()}`}>{ch.status}</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                        ${ch.total_value.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Stock movements */}
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <History size={20} style={{ color: '#fbbf24' }} />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Recent Stock Movements</h2>
            </div>
            {recentLogs.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No logs recorded. Adjust products stock to begin tracking.</p>
            ) : (
              <div className="activity-list">
                {recentLogs.map((log) => (
                  <div className="activity-item" key={log.id}>
                    <div className="activity-detail">
                      <span className="activity-title" style={{ fontWeight: 700 }}>{log.product_name}</span>
                      <span className="activity-meta">Reason: {log.reason}</span>
                      <span className="activity-meta">
                        Logged by: {log.username || 'System'} | {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                      <span className={`badge ${log.movement_type.toLowerCase()}`}>
                        {log.movement_type} {log.quantity_changed}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
export default Dashboard;
