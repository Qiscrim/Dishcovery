// frontend/src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import AIRecipeGenerator from './components/AIRecipeGenerator';
import FridgeAnalyzer from './components/FridgeAnalyzer';
import { Camera, Sparkles, ChefHat } from 'lucide-react';
import './App.css';

function Navigation() {
  const location = useLocation();
  
  return (
    <nav className="bg-white shadow-sm border-b border-green-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
              <ChefHat className="text-white" size={24} />
            </div>
            <span className="text-2xl font-bold text-gray-800">DishCovery</span>
          </Link>
          
          {/* Navigation Links */}
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                location.pathname === '/'
                  ? 'bg-green-50 text-green-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Sparkles size={20} />
              AI Generator
            </Link>
            <Link
              to="/fridge-analyzer"
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                location.pathname === '/fridge-analyzer'
                  ? 'bg-green-50 text-green-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Camera size={20} />
              Fridge Analyzer
            </Link>
            <button className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg font-medium hover:from-green-600 hover:to-emerald-700 transition-all shadow-sm">
              Sign Up
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
        <Navigation />
        
        {/* Routes */}
        <Routes>
          <Route path="/" element={<AIRecipeGenerator />} />
          <Route path="/fridge-analyzer" element={<FridgeAnalyzer />} />
        </Routes>

        {/* Toast Notifications */}
        <Toaster position="top-right" richColors />
      </div>
    </Router>
  );
}

export default App;