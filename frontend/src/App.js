// frontend/src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import Home from './components/Home';
import AIRecipeGenerator from './components/AIRecipeGenerator';
import FridgeAnalyzer from './components/FridgeAnalyzer';
import SearchRecipe from './components/SearchRecipe';
import { Camera, Sparkles, ChefHat, Search, User, LogOut } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { AuthProvider } from './context/AuthContext';
import Login from './components/Login';
import Signup from './components/Signup';
import Profile from './components/Profile';
import './App.css';


function Navigation() {
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [showFeaturesDropdown, setShowFeaturesDropdown] = React.useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = React.useState(false);
  const [showMobileMenu, setShowMobileMenu] = React.useState(false);

  const handleLogout = () => {
    logout();
    setShowProfileDropdown(false);
    window.location.href = '/';
  };

  const features = [
    { path: '/search-recipe', icon: Search, label: 'Search Recipe' },
    { path: '/ai-generator', icon: Sparkles, label: 'AI Generator' },
    { path: '/fridge-analyzer', icon: Camera, label: 'Fridge Analyzer' },
  ];

  return (
    <nav className="fixed top-0 w-full bg-white/95 backdrop-blur-md border-b border-orange-100 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shadow-md">
              <ChefHat className="text-white" size={24} />
            </div>
            <span className="text-2xl font-serif font-bold bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
              DishCovery
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {/* Features Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowFeaturesDropdown(!showFeaturesDropdown)}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-orange-600 font-medium transition-colors rounded-lg hover:bg-orange-50"
              >
                Features
                <svg className={`w-4 h-4 transition-transform ${showFeaturesDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {showFeaturesDropdown && (
                <div className="absolute top-full left-0 mt-1 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {features.map((feature) => {
                    const Icon = feature.icon;
                    return (
                      <Link
                        key={feature.path}
                        to={feature.path}
                        onClick={() => setShowFeaturesDropdown(false)}
                        className={`flex items-center gap-3 px-4 py-3 transition-colors ${
                          location.pathname === feature.path
                            ? 'bg-orange-50 text-orange-600'
                            : 'text-gray-700 hover:bg-orange-50 hover:text-orange-600'
                        }`}
                      >
                        <Icon size={18} />
                        <span className="font-medium">{feature.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Auth Section */}
            {isAuthenticated ? (
              // Logged In: Profile Dropdown
              <div className="relative">
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-orange-600 font-medium transition-colors rounded-lg hover:bg-orange-50"
                >
                  <User size={20} />
                  <span>{user?.username}</span>
                  <svg className={`w-4 h-4 transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showProfileDropdown && (
                  <div className="absolute top-full right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                    <Link
                      to="/profile"
                      onClick={() => setShowProfileDropdown(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-orange-50 hover:text-orange-600 transition-colors"
                    >
                      <User size={18} />
                      <span className="font-medium">My Profile</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={18} />
                      <span className="font-medium">Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              // Not Logged In: Login & Sign Up
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="px-6 py-2 text-gray-700 font-medium hover:text-orange-600 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-6 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all shadow-md hover:shadow-lg"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="md:hidden p-2 text-gray-700 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {showMobileMenu ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {showMobileMenu && (
          <div className="md:hidden py-4 border-t border-orange-100 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="space-y-1">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Link
                    key={feature.path}
                    to={feature.path}
                    onClick={() => setShowMobileMenu(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      location.pathname === feature.path
                        ? 'bg-orange-50 text-orange-600'
                        : 'text-gray-700 hover:bg-orange-50 hover:text-orange-600'
                    }`}
                  >
                    <Icon size={18} />
                    <span className="font-medium">{feature.label}</span>
                  </Link>
                );
              })}
            </div>

            {isAuthenticated ? (
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
                <Link
                  to="/profile"
                  onClick={() => setShowMobileMenu(false)}
                  className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-orange-50 hover:text-orange-600 rounded-lg transition-colors"
                >
                  <User size={18} />
                  <span className="font-medium">My Profile</span>
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <LogOut size={18} />
                  <span className="font-medium">Logout</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                <Link
                  to="/login"
                  onClick={() => setShowMobileMenu(false)}
                  className="block px-4 py-2 text-center text-gray-700 font-medium hover:text-orange-600 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setShowMobileMenu(false)}
                  className="block px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold text-center hover:from-orange-600 hover:to-amber-600 transition-all shadow-md"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

function App() {
  return (
    <AuthProvider> {/* Add this wrapper */}
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
          <Navigation />
          
          {/* Routes */}
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />           
            <Route path="/signup" element={<Signup />} /> 
            <Route path="/profile" element={<Profile />} />        
            <Route path="/ai-generator" element={<AIRecipeGenerator />} />
            <Route path="/fridge-analyzer" element={<FridgeAnalyzer />} />
            <Route path="/search-recipe" element={<SearchRecipe />} />
          </Routes>

          {/* Toast Notifications */}
          <Toaster position="bottom-right" richColors />
        </div>
          </Router>
    </AuthProvider>
  );
}

export default App;