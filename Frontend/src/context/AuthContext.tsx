import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { authApi } from '../api/auth';
import { usersApi } from '../api/users';

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (username: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Restore session
  useEffect(() => {
    const storedToken = localStorage.getItem('parkyar_token');
    const storedRole = localStorage.getItem('parkyar_role') as UserRole;
    
    if (storedToken && storedRole) {
      setToken(storedToken);
      setRole(storedRole);
      
      // Load current user profile from DB
      usersApi.getProfile(storedRole)
        .then((profile) => {
          setUser(profile);
        })
        .catch(() => {
          // If error (invalid state), logout
          logout();
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (username: string, password: string, targetRole: UserRole) => {
    setLoading(true);
    try {
      const response = await authApi.login(username, password, targetRole);
      setUser(response.user);
      setToken(response.token);
      setRole(targetRole);
      localStorage.setItem('parkyar_token', response.token);
      localStorage.setItem('parkyar_role', targetRole);
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('parkyar_token');
    localStorage.removeItem('parkyar_role');
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!role) return;
    try {
      const updated = await usersApi.updateProfile(role, data);
      setUser(updated);
    } catch (error) {
      console.error('Failed to update profile:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    token,
    role,
    isAuthenticated: !!token,
    loading,
    login,
    logout,
    updateProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
