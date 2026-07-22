import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Customers } from './pages/Customers';
import { Products } from './pages/Products';
import { Challans } from './pages/Challans';
import { Profile } from './pages/Profile';

export const App: React.FC = () => {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  if (loading) {
    return (
      <div className="spinner-container" style={{ height: '100vh', width: '100vw' }}>
        <div className="spinner" />
      </div>
    );
  }

  // Guest view - Render Login only
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // Authenticated view - Render full ERP Layout
  return (
    <div className="app-wrapper">
      {/* Mobile Header */}
      <div className="mobile-header">
        <div style={{ fontSize: '1rem', fontWeight: 800 }}>ERP+CRM Operations</div>
        <button 
          onClick={toggleSidebar} 
          className="btn btn-secondary btn-sm"
          style={{ padding: '6px 12px' }}
        >
          Menu
        </button>
      </div>

      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      {/* Main Content Pane */}
      <div className="main-layout">
        <Navbar onMenuToggle={toggleSidebar} />
        
        <main className="content-container">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/products" element={<Products />} />
            <Route path="/challans" element={<Challans />} />
            <Route path="/profile" element={<Profile />} />
            {/* Fallback routing */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};
export default App;
