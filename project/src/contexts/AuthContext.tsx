import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api, ApiError } from '../services/api';

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check for existing token and validate it
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (token) {
      // If we have a token, validate it
      validateToken();
    } else if (storedUser) {
      // If no token but we have stored user data, try to restore session
      try {
        const userData = JSON.parse(storedUser);
        console.log('Restoring user session from localStorage:', userData);
        setUser(userData);
        setLoading(false);
      } catch (error) {
        console.error('Error parsing stored user data:', error);
        localStorage.removeItem('user');
        setLoading(false);
      }
    } else {
      // No stored data, user needs to login
      setLoading(false);
    }
  }, []);

  const validateToken = async () => {
    try {
      console.log('Validating token...');
      const response = await api.getProfile();
      console.log('Token validation successful:', response.user);
      setUser(response.user);
      
      // Update stored user data with fresh data from server
      localStorage.setItem('user', JSON.stringify(response.user));
    } catch (error) {
      console.error('Token validation failed:', error);
      
      // Check if we have stored user data to fall back to
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          console.log('Token validation failed, but restoring session from localStorage:', userData);
          setUser(userData);
          // Don't remove the token immediately, let the user continue with stored session
          // The token will be removed on next API call if it's truly invalid
        } catch (parseError) {
          console.error('Error parsing stored user data:', parseError);
          // Token is invalid and stored data is corrupted, clean up
          api.setToken(null);
          localStorage.removeItem('user');
          setUser(null);
        }
      } else {
        // No stored data, token is invalid
        api.setToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.login(username, password);
      setUser(response.user);
      
      // Ensure token is properly set
      if (response.token) {
        api.setToken(response.token);
      }
      
      // Store user data in localStorage for session persistence
      localStorage.setItem('user', JSON.stringify(response.user));
      console.log('User data stored in localStorage:', response.user);
      
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      
      // For development, fall back to mock authentication if backend is not available
      if (import.meta.env.DEV && (error instanceof ApiError && error.status === 0)) {
        console.log('Backend not available, using mock authentication for development');
        const mockUsers = [
          {
            id: '1',
            username: 'admin',
            email: 'admin@company.com',
            role: 'admin',
            createdAt: '2024-01-01T00:00:00Z',
            lastLogin: new Date().toISOString()
          },
          {
            id: '2',
            username: 'contributor',
            email: 'contributor@company.com', 
            role: 'contributor',
            createdAt: '2024-01-15T00:00:00Z',
            lastLogin: new Date().toISOString()
          },
          {
            id: '3',
            username: 'viewer',
            email: 'viewer@company.com',
            role: 'viewer',
            createdAt: '2024-02-01T00:00:00Z',
            lastLogin: new Date().toISOString()
          }
        ];
        
        const foundUser = mockUsers.find(u => u.username === username);
        if (foundUser && password === 'password') {
          const updatedUser = { ...foundUser, lastLogin: new Date().toISOString() };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
          return true;
        }
      }
      
      if (error instanceof ApiError) {
        setError(error.message);
      } else {
        setError('Login failed. Please try again.');
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setError(null);
      // Clear both token and mock user data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      login,
      logout,
      isAuthenticated: !!user,
      loading,
      error
    }}>
      {children}
    </AuthContext.Provider>
  );
};