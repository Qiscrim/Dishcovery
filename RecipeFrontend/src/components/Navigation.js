import React from 'react';
import { ChefHat } from 'lucide-react';

const Navigation = ({ currentPage, setCurrentPage }) => (
  <nav style={{
    backgroundColor: 'white',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    padding: '1rem 0'
  }}>
    <div style={{
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '0 1.5rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '1.25rem',
        fontWeight: 'bold',
        color: '#1f2937'
      }}>
        <div style={{
          width: '32px',
          height: '32px',
          backgroundColor: '#22c55e',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white'
        }}>
          <ChefHat size={20} />
        </div>
        <span>DishCovery</span>
      </div>

      <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
        <button 
          onClick={() => setCurrentPage('home')}
          style={{
            fontWeight: '500',
            color: currentPage === 'home' ? '#22c55e' : '#6b7280',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          Home
        </button>
        <button 
          onClick={() => setCurrentPage('generator')}
          style={{
            fontWeight: '500',
            color: currentPage === 'generator' ? '#22c55e' : '#6b7280',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          Recipes
        </button>
        <button 
          onClick={() => alert('AI Generator page coming soon!')}
          style={{
            fontWeight: '500',
            color: '#6b7280',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          AI Generator
        </button>
        <button 
          onClick={() => {
            setCurrentPage('home');
            setTimeout(() => {
              document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          }}
          style={{
            fontWeight: '500',
            color: '#6b7280',
            background: 'none',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          About
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button
          onClick={() => alert('Login page coming soon!')}
          style={{
          padding: '0.5rem 1.5rem',
          border: '2px solid #22c55e',
          color: '#22c55e',
          borderRadius: '8px',
          fontWeight: '600',
          background: 'white',
          cursor: 'pointer'
        }}>
          Login
        </button>
        <button 
          onClick={() => alert('Signup page coming soon!')}
          style={{
          padding: '0.5rem 1.5rem',
          backgroundColor: '#22c55e',
          color: 'white',
          borderRadius: '8px',
          fontWeight: '600',
          border: 'none',
          cursor: 'pointer'
        }}>
          Sign Up
        </button>
      </div>
    </div>
  </nav>
);

export default Navigation;
