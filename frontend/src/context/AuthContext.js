import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

// Create the context
const AuthContext = createContext();

// Backend API URL
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

/**
 * AuthProvider - Wraps your entire app to provide authentication
 * 
 * Usage in App.js:
 * <AuthProvider>
 *   <App />
 * </AuthProvider>
 */
export const AuthProvider = ({ children }) => {
  // State
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check if user is logged in on app load
  useEffect(() => {
    checkAuth();
  }, []);

  // Check authentication status
  const checkAuth = async () => {
    try {
      // Get token from localStorage
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        // Verify token is still valid by calling /me endpoint
        const response = await axios.get(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${storedToken}`
          }
        });

        // Token is valid
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        setIsAuthenticated(true);
      }
    } catch (error) {
      // Token is invalid or expired
      console.log('Token validation failed:', error);
      logout(); // Clear invalid data
    } finally {
      setLoading(false);
    }
  };

  // Signup function
  const signup = async (username, email, password) => {
    try {
      // Step 1: Create account
      const signupResponse = await axios.post(`${API_URL}/auth/signup`, {
        username,
        email,
        password
      });

      console.log('✅ Signup successful:', signupResponse.data);

      // Step 2: Auto-login after signup
      await login(email, password);

      return { success: true };
    } catch (error) {
      console.error('❌ Signup failed:', error);
      
      // Get error message from backend
      const errorMessage = error.response?.data?.detail || 'Signup failed. Please try again.';
      toast.error(errorMessage);
      
      return { success: false, error: errorMessage };
    }
  };

  // Login function
  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password
      });

      const { access_token, username, email: userEmail } = response.data;

      // Store in state
      setToken(access_token);
      setUser({ username, email: userEmail });
      setIsAuthenticated(true);

      // Store in localStorage (persists across page refreshes)
      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify({ username, email: userEmail }));

      toast.success(`Welcome back, ${username}!`);
      
      return { success: true };
    } catch (error) {
      console.error('❌ Login failed:', error);
      
      const errorMessage = error.response?.data?.detail || 'Invalid email or password';
      toast.error(errorMessage);
      
      return { success: false, error: errorMessage };
    }
  };

  // Logout function
  const logout = () => {
    // Clear state
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);

    // Clear localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    toast.success('Logged out successfully');
  };

  // Get authenticated axios instance (with token in headers)
  const getAuthAxios = () => {
    return axios.create({
      baseURL: API_URL,
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  };

  // Value object that will be available to all components
  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    signup,
    login,
    logout,
    getAuthAxios
  };

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * useAuth - Custom hook to use authentication in any component
 * 
 * Usage in components:
 * const { user, login, logout, isAuthenticated } = useAuth();
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};

export default AuthContext;