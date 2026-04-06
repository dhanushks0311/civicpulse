// client/src/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { getMe, logout as apiLogout } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // On app load, check if there's an active session
  useEffect(() => {
    getMe()
      .then(res  => setUser(res.data.user))
      .catch(()  => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const signOut = async () => {
    await apiLogout().catch(() => {});
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook — use this anywhere you need the current user
export const useAuth = () => useContext(AuthContext);
