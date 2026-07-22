import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { User, ShieldAlert, Key, UserPlus } from 'lucide-react';

export const Profile: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();

  // Registration Form state (Admin only)
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'Admin' | 'Sales' | 'Warehouse' | 'Accounts'>('Sales');
  const [submitting, setSubmitting] = useState(false);

  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUsername.trim() || !regEmail.trim() || !regPassword.trim()) {
      showToast('Please fill in all registration fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        username: regUsername.toLowerCase(),
        email: regEmail.toLowerCase(),
        password: regPassword,
        role: regRole
      };
      
      const res = await axios.post('/api/auth/register', payload);
      showToast(res.data.message || 'New employee user account registered!', 'success');
      
      // Reset form
      setRegUsername('');
      setRegEmail('');
      setRegPassword('');
      setRegRole('Sales');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to register new user account.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: hasRole(['Admin']) ? '1.2fr 1fr' : '1fr', gap: '24px' }}>
      
      {/* Current User details */}
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <User size={22} style={{ color: 'var(--primary-accent)' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>My Employee Account Profile</h2>
        </div>

        <table style={{ width: '100%', fontSize: '0.9rem', borderSpacing: '0 12px' }}>
          <tbody>
            <tr>
              <td style={{ color: 'var(--text-secondary)', width: '150px' }}>Username Reference:</td>
              <td style={{ fontWeight: 600 }}>{user.username}</td>
            </tr>
            <tr>
              <td style={{ color: 'var(--text-secondary)' }}>Email Address:</td>
              <td>{user.email}</td>
            </tr>
            <tr>
              <td style={{ color: 'var(--text-secondary)' }}>System Role Assignment:</td>
              <td>
                <span className="sidebar-user-role" style={{ fontSize: '0.8rem', background: 'rgba(99, 102, 241, 0.1)', padding: '4px 8px', borderRadius: '4px' }}>
                  {user.role}
                </span>
              </td>
            </tr>
            <tr>
              <td style={{ color: 'var(--text-secondary)' }}>Account Status:</td>
              <td>
                <span className="badge active" style={{ fontSize: '0.75rem' }}>Active & Verified</span>
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ marginTop: '24px', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid var(--border-glow)', display: 'flex', gap: '12px', alignItems: 'center' }}>
          <ShieldAlert size={20} style={{ color: '#fbbf24', flexShrink: 0 }} />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
            Your account permissions are governed by role settings. Unauthorized access to restricted modules is logged for audit reviews.
          </span>
        </div>
      </div>

      {/* Admin Registration Desk */}
      {hasRole(['Admin']) && (
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <UserPlus size={22} style={{ color: 'var(--success)' }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Employee Registration Desk</h2>
          </div>

          <form onSubmit={handleRegisterUser}>
            <div className="form-group">
              <label>Select Workspace Username *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. warehouse_manager"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                required
                disabled={submitting}
              />
            </div>

            <div className="form-group">
              <label>Corporate Email *</label>
              <input
                type="email"
                className="form-control"
                placeholder="e.g. storage@company.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
                disabled={submitting}
              />
            </div>

            <div className="form-group">
              <label>Temporary Account Password *</label>
              <div className="search-input-wrapper">
                <Key className="search-icon" size={16} />
                <input
                  type="password"
                  className="form-control"
                  placeholder="minimum 6 characters"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="form-group">
              <label>System Role Assignment *</label>
              <select 
                value={regRole} 
                onChange={(e) => setRegRole(e.target.value as any)}
                disabled={submitting}
              >
                <option value="Admin">Admin (Full Control)</option>
                <option value="Sales">Sales Desk (Leads & Challans)</option>
                <option value="Warehouse">Warehouse Operator (Stock Logs & Catalog)</option>
                <option value="Accounts">Accounts Officer (Details & Status Adjustments)</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '8px' }}
              disabled={submitting}
            >
              {submitting ? (
                <span className="spinner" style={{ width: '16px', height: '16px' }} />
              ) : (
                <>
                  <UserPlus size={18} />
                  <span>Register Employee User</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

    </div>
  );
};
export default Profile;
