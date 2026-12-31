import React, { createContext, useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';
import { setCartOwner } from '../redux/cartSlice';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('userInfo');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (_error) {
      localStorage.removeItem('userInfo');
      return null;
    }
  });

  const login = useCallback((userData) => {
    setUser(userData);
    localStorage.setItem('userInfo', JSON.stringify(userData));
    dispatch(setCartOwner(userData?.id || userData?._id || userData?.email || 'guest'));
  }, [dispatch]);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('userInfo');
    dispatch(setCartOwner('guest'));
  }, [dispatch]);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

