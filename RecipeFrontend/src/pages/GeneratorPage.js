import React from 'react';

const GeneratorPage = ({ ingredients, setIngredients, recipes, isLoading, generateRecipes, onRecipeClick }) => (
  <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
    <section style={{
      background: 'linear-gradient(to bottom right, #166534, #14532d)',
      color: 'white',
      padding: '4rem 1.5rem',
      textAlign: 'center'
    }}>
      <div style={{ maxWidth: '896px', margin: '0 auto' }}>
        <h1 style={{
          fontSize: '3rem',
          fontWeight: 'bold',
          marginBottom: '1rem'
        }}>
          Discover Delicious Recipes on One Click!
        </h1>
        <p style={{
          fontSize: '1.125rem',
          marginBottom: '2rem',
          opacity: 0.95
        }}>
          Simply enter the ingredients you have on hand, and we will provide amazing recipes tailored to your tastes.
        </p>
        
        <div style={{
          display: 'flex',
          gap: '1rem',
          backgroundColor: 'white',
          padding: '0.5rem',
          borderRadius: '12px',
          boxShadow: '0 10px 15px rgba(0,0,0,0.1)',
          maxWidth: '672px',
          margin: '0 auto'
        }}>
          <input
            type="text"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder="Enter ingredients (e.g., chicken, rice, tomatoes)"
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              color: '#1f2937',
              border: 'none',
              outline: 'none',
              fontSize: '1rem'
            }}
            onKeyPress={(e) => e.key === 'Enter' && generateRecipes()}
          />
          <button
            onClick={generateRecipes}
            style={{
              padding: '0.75rem 2rem',
              background: 'linear-gradient(to right, #22c55e, #16a34a)',
              color: 'white',
              borderRadius: '6px',
              fontWeight: 'bold',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}
          >
            Search
          </button>
        </div>
      </div>
    </section>

    <section style={{ padding: '3rem 1.5rem' }}>
      <div style={{ maxWidth: '1152px', margin: '0 auto' }}>
        {!isLoading && recipes.length === 0 && (
          <div style={{
            backgroundColor: 'white',
            border: '4px dashed #d1d5db',
            borderRadius: '16px',
            padding: '4rem',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '8rem', marginBottom: '1.5rem' }}>👨‍🍳</div>
            <h2 style={{
              fontSize: '1.875rem',
              fontWeight: 'bold',
              color: '#1f2937',
              marginBottom: '0.75rem'
            }}>
              No Recipes Yet
            </h2>
            <p style={{ color: '#6b7280', fontSize: '1.125rem' }}>
              Enter your ingredients above to discover your next favorite meal.
            </p>
          </div>
        )}

        {isLoading && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '4rem',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '8rem', marginBottom: '1.5rem' }}>👨‍🍳</div>
            <h2 style={{
              fontSize: '1.875rem',
              fontWeight: 'bold',
              color: '#1f2937',
              marginBottom: '1.5rem'
            }}>
              Finding Recipes...
            </h2>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
              <div style={{
                width: '12px',
                height: '12px',
                backgroundColor: '#22c55e',
                borderRadius: '50%',
                animation: 'bounce 1s infinite'
              }}></div>
              <div style={{
                width: '12px',
                height: '12px',
                backgroundColor: '#22c55e',
                borderRadius: '50%',
                animation: 'bounce 1s infinite 0.2s'
              }}></div>
              <div style={{
                width: '12px',
                height: '12px',
                backgroundColor: '#22c55e',
                borderRadius: '50%',
                animation: 'bounce 1s infinite 0.4s'
              }}></div>
            </div>
          </div>
        )}

        {!isLoading && recipes.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '2rem'
          }}>
            {recipes.map((recipe) => (
              <div
                key={recipe.id}
                onClick={() => onRecipeClick(recipe)}
                style={{
                  backgroundColor: 'white',
                  borderRadius: '16px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'transform 0.3s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-8px)';
                  e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                }}
              >
                {recipe.image ? (
                  <img
                    src={recipe.image}
                    alt={recipe.name}
                    style={{ width: '100%', height: '220px', objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    style={{
                      height: '220px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '5rem',
                      background: 'linear-gradient(to bottom right, #f0fdf4, #dcfce7)',
                    }}
                  >
                    🍽️
                  </div>
                )}
                <div style={{ padding: '1.5rem' }}>
                  <h3
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 'bold',
                      color: '#1f2937',
                      marginBottom: '0.75rem',
                    }}
                  >
                    {recipe.name}
                  </h3>
                  <div
                    style={{
                      display: 'flex',
                      gap: '1rem',
                      color: '#6b7280',
                      fontSize: '0.875rem',
                      marginBottom: '1rem',
                    }}
                  >
                    <span>⏱️ {recipe.time}</span>
                    <span>📊 {recipe.difficulty}</span>
                    <span>🌍 {recipe.cuisine}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>

    <style>{`
      @keyframes bounce {
        0%, 100% { transform: scale(0); }
        40% { transform: scale(1); }
      }
    `}</style>
  </div>
);

export default GeneratorPage;
