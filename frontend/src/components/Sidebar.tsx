import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  FileSpreadsheet, 
  User, 
  LogOut, 
  Briefcase 
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();

  const handleLinkClick = () => {
    // Close sidebar on mobile after clicking
    if (window.innerWidth <= 768) {
      setIsOpen(false);
    }
  };

  if (!user) return null;

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <Briefcase size={22} className="sidebar-brand-icon" style={{ color: '#818cf8' }} />
        <span>ERP+CRM Portal</span>
      </div>

      <ul className="sidebar-menu">
        <li className="sidebar-item" onClick={handleLinkClick}>
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
        </li>

        <li className="sidebar-item" onClick={handleLinkClick}>
          <NavLink to="/customers" className={({ isActive }) => isActive ? 'active' : ''}>
            <Users size={18} />
            <span>Customers CRM</span>
          </NavLink>
        </li>

        <li className="sidebar-item" onClick={handleLinkClick}>
          <NavLink to="/products" className={({ isActive }) => isActive ? 'active' : ''}>
            <Package size={18} />
            <span>Products</span>
          </NavLink>
        </li>

        <li className="sidebar-item" onClick={handleLinkClick}>
          <NavLink to="/challans" className={({ isActive }) => isActive ? 'active' : ''}>
            <FileSpreadsheet size={18} />
            <span>Sales Challans</span>
          </NavLink>
        </li>

        <li className="sidebar-item" onClick={handleLinkClick}>
          <NavLink to="/profile" className={({ isActive }) => isActive ? 'active' : ''}>
            <User size={18} />
            <span>Profile</span>
          </NavLink>
        </li>
      </ul>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <span className="sidebar-user-name">{user.username}</span>
          <span className="sidebar-user-role">{user.role}</span>
        </div>
        <button onClick={logout} className="sidebar-logout">
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};
export default Sidebar;
