import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(true);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const data = await authService.getMe();
      setAdmin(data.admin);
      setCloudinaryConfigured(Boolean(data.cloudinaryConfigured));
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (email, password) => {
    const data = await authService.login({ email, password });
    setAdmin(data.admin);
    setCloudinaryConfigured(Boolean(data.cloudinaryConfigured));
    return data;
  };

  const logout = async () => {
    await authService.logout();
    setAdmin(null);
  };

  const updateAdminState = (updatedAdmin) => {
    setAdmin(updatedAdmin);
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        cloudinaryConfigured,
        loading,
        isAuthenticated: Boolean(admin),
        login,
        logout,
        checkSession,
        updateAdminState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
