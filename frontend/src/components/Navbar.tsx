import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, User, Bell } from 'lucide-react';

interface NavbarProps {
  onMenuToggle: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onMenuToggle }) => {
  const { user } = useAuth();
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard Overview';
    if (path.startsWith('/customers')) return 'Customer Relationship Management';
    if (path.startsWith('/products')) return 'Product Inventory Operations';
    if (path.startsWith('/challans')) return 'Sales Challans & Dispatch';
    if (path === '/profile') return 'User Profile';
    return 'ERP Management Portal';
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button 
          onClick={onMenuToggle} 
          className="modal-close" 
          style={{ display: 'flex', color: 'var(--text-primary)', padding: '4px' }}
        >
          <Menu size={22} />
        </button>
        <span className="navbar-title">{getPageTitle()}</span>
      </div>

      <div className="navbar-actions">
        <button className="modal-close" style={{ display: 'flex', padding: '6px', color: 'var(--text-secondary)' }}>
          <Bell size={18} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingLeft: '8px', borderLeft: '1px solid var(--border-glow)' }}>
          <User size={16} style={{ color: '#818cf8' }} />
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.username}</span>
        </div>
      </div>
    </nav>
  );
};
export default Navbar;
