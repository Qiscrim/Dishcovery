import React from 'react';

const HomePage = ({ setCurrentPage }) => (
  <div style={{ minHeight: '100vh' }}>
    <section style={{
      background: 'linear-gradient(to bottom right, #f0fdf4, #dcfce7)',
      padding: '6rem 1.5rem',
      textAlign: 'center'
    }}>
      <div style={{ maxWidth: '896px', margin: '0 auto' }}>
        <h1 style={{
          fontSize: '3rem',
          fontWeight: 'bold',
          color: '#1f2937',
          marginBottom: '1.5rem'
        }}>
          Welcome to DishCovery
        </h1>
        <p style={{
          fontSize: '1.25rem',
          color: '#4b5563',
          marginBottom: '2rem',
          maxWidth: '672px',
          margin: '0 auto 2rem auto'
        }}>
          Discover delicious recipes tailored to your ingredients, dietary preferences, and taste. Let us help you create amazing meals with what you have!
        </p>
        <button 
          onClick={() => setCurrentPage('generator')}
          style={{
            padding: '1rem 2.5rem',
            backgroundColor: '#22c55e',
            color: 'white',
            borderRadius: '8px',
            fontWeight: '600',
            fontSize: '1.125rem',
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}
        >
          Get Started Now
        </button>
      </div>
    </section>

    <section style={{ padding: '4rem 1.5rem' }}>
      <div style={{
        maxWidth: '1152px',
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '2rem'
      }}>
        {[
          { icon: '🤖', title: 'AI-Powered Recipes', desc: 'Our advanced AI generates personalized recipes based on the ingredients you have on hand.' },
          { icon: '🥗', title: 'Smart Suggestions', desc: 'Get recipe recommendations that match your taste preferences and cooking style.' },
          { icon: '⏰', title: 'Quick & Easy', desc: 'Find recipes for any occasion - from quick weeknight dinners to special celebrations.' }
        ].map((feature, i) => (
          <div key={i} style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{feature.icon}</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1f2937', marginBottom: '0.75rem' }}>
              {feature.title}
            </h3>
            <p style={{ color: '#4b5563', lineHeight: '1.6' }}>{feature.desc}</p>
          </div>
        ))}
      </div>
    </section>

    <section id="about" style={{
      background: 'linear-gradient(to bottom right, #dcfce7, #bbf7d0)',
      padding: '6rem 1.5rem',
      textAlign: 'center'
    }}>
      <div style={{ maxWidth: '896px', margin: '0 auto' }}>
        <h2 style={{
          fontSize: '2.5rem',
          fontWeight: 'bold',
          color: '#1f2937',
          marginBottom: '1.5rem'
        }}>
          About DishCovery
        </h2>
        <p style={{
          fontSize: '1.125rem',
          color: '#374151',
          lineHeight: '1.6'
        }}>
          DishCovery is your personal cooking companion that helps reduce food waste and discover new meals. 
          Simply enter the ingredients you have, and let our AI create delicious recipes just for you. 
          No more wondering what to cook - start your culinary adventure today!
        </p>
      </div>
    </section>
  </div>
);

export default HomePage;
