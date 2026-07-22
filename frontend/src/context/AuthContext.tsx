import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'Admin' | 'Sales' | 'Warehouse' | 'Accounts';
}

interface AuthContextProps {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (loginIdentifier: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (roles: ('Admin' | 'Sales' | 'Warehouse' | 'Accounts')[]) => boolean;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

// Set default axios base URL to match local development proxy
axios.defaults.baseURL = '';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Initialize state from LocalStorage
  useEffect(() => {
    const storedToken = localStorage.getItem('erp_token');
    const storedUser = localStorage.getItem('erp_user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
    }
    setLoading(false);
  }, []);

  const login = async (loginIdentifier: string, password: string) => {
    setLoading(true);
    try {
      const response = await axios.post('/api/auth/login', { loginIdentifier, password });
      const { token: receivedToken, user: receivedUser } = response.data;

      localStorage.setItem('erp_token', receivedToken);
      localStorage.setItem('erp_user', JSON.stringify(receivedUser));

      setToken(receivedToken);
      setUser(receivedUser);

      axios.defaults.headers.common['Authorization'] = `Bearer ${receivedToken}`;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('erp_token');
    localStorage.removeItem('erp_user');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  const hasRole = (roles: ('Admin' | 'Sales' | 'Warehouse' | 'Accounts')[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
