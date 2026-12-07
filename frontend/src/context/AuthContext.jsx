import React, { createContext, useState, useEffect } from 'react';
import API from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('opspilot_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        console.error('Failed to parse stored user:', err);
        localStorage.removeItem('opspilot_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await API.post('/auth/login', { email, password });
    const userData = res.data;
    setUser(userData);
    localStorage.setItem('opspilot_user', JSON.stringify(userData));
    return userData;
  };

  const register = async (name, email, password, role) => {
    const res = await API.post('/auth/register', { name, email, password, role });
    const userData = res.data;
    setUser(userData);
    localStorage.setItem('opspilot_user', JSON.stringify(userData));
    return userData;
  };

  const demoLogin = async (role = 'Citizen') => {
    const emailMap = {
      Administrator: 'admin@civicops.in',
      'Operations Manager': 'admin@civicops.in',
      Officer: 'officer@civicops.in',
      'Field Officer': 'officer@civicops.in',
      Citizen: 'citizen@civicops.in',
    };
    const email = emailMap[role] || 'citizen@civicops.in';
    return await login(email, 'password123');
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('opspilot_user');
  };

  const isAdmin = user ? ['Administrator', 'Operations Manager'].includes(user.role) : false;
  const isOfficer = user ? ['Officer', 'Field Officer'].includes(user.role) : false;
  const isCitizen = user ? user.role === 'Citizen' : false;

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, isOfficer, isCitizen, login, register, demoLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
