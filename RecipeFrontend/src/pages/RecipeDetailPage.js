import React from 'react';

const RecipeDetailPage = ({ recipe, details, loading, onBack }) => {
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
        <div style={{ maxWidth: '896px', margin: '0 auto', padding: '3rem 1.5rem' }}>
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
              Loading Recipe Details...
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
        </div>
      </div>
    );
  }

  if (!details) return null;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      <div style={{ maxWidth: '896px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.5rem',
            backgroundColor: 'white',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontWeight: '600',
            color: '#374151',
            cursor: 'pointer',
            marginBottom: '2rem'
          }}
        >
          ← Back to Recipes
        </button>

        <div style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          {details.image && (
            <img
              src={details.image}
              alt={details.title}
              style={{ width: '100%', height: '400px', objectFit: 'cover' }}
            />
          )}

          <div style={{ padding: '2rem' }}>
            <h1 style={{
              fontSize: '2.5rem',
              fontWeight: 'bold',
              color: '#1f2937',
              marginBottom: '1rem'
            }}>
              {details.title}
            </h1>

            {/* Recipe info (time, servings, cuisine) */}
            <div style={{
              display: 'flex',
              gap: '1.5rem',
              flexWrap: 'wrap',
              marginBottom: '2rem',
              paddingBottom: '1.5rem',
              borderBottom: '2px solid #e5e7eb'
            }}>
              {details.readyInMinutes && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.25rem' }}>⏱️</span>
                  <span style={{ color: '#6b7280' }}>{details.readyInMinutes} mins</span>
                </div>
              )}
              {details.servings && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.25rem' }}>👥</span>
                  <span style={{ color: '#6b7280' }}>{details.servings} servings</span>
                </div>
              )}
              {details.cuisines?.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.25rem' }}>🌍</span>
                  <span style={{ color: '#6b7280' }}>{details.cuisines.join(', ')}</span>
                </div>
              )}
            </div>

            {/* About */}
            {details.summary && (
              <div style={{ marginBottom: '2rem' }}>
                <h2 style={{
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: '#1f2937',
                  marginBottom: '1rem'
                }}>
                  About This Recipe
                </h2>
                <p
                  style={{ color: '#4b5563', lineHeight: '1.7' }}
                  dangerouslySetInnerHTML={{ __html: details.summary }}
                />
              </div>
            )}

            {/* Ingredients Section */}
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: '#1f2937',
                marginBottom: '1rem'
              }}>
                Ingredients
              </h2>

              {details.extendedIngredients?.length > 0 ? (
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  display: 'grid',
                  gap: '0.75rem'
                }}>
                  {details.extendedIngredients.map((ingredient, index) => (
                    <li key={index} style={{
                      padding: '1rem',
                      backgroundColor: '#f9fafb',
                      borderRadius: '8px',
                      color: '#374151'
                    }}>
                      • {ingredient.original}
                    </li>
                  ))}
                </ul>
              ) : (
                <div style={{
                  padding: '1rem',
                  backgroundColor: '#fef3c7',
                  borderRadius: '8px',
                  border: '2px solid #fbbf24'
                }}>
                  <p style={{ color: '#92400e' }}>⚠️ No ingredients listed for this recipe.</p>
                </div>
              )}
            </div>

            {/* Instructions */}
            {details.analyzedInstructions?.length > 0 ? (
              <div>
                <h2 style={{
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: '#1f2937',
                  marginBottom: '1rem'
                }}>
                  Instructions
                </h2>
                {details.analyzedInstructions.map((instruction, idx) => (
                  <div key={idx}>
                    {instruction.name && (
                      <h3 style={{
                        fontSize: '1.25rem',
                        fontWeight: '600',
                        color: '#1f2937',
                        marginBottom: '1rem'
                      }}>
                        {instruction.name}
                      </h3>
                    )}
                    <ol style={{
                      listStyle: 'none',
                      padding: 0,
                      display: 'grid',
                      gap: '1rem',
                      counterReset: 'step-counter'
                    }}>
                      {instruction.steps.map((step) => (
                        <li
                          key={step.number}
                          style={{
                            padding: '1.5rem',
                            backgroundColor: '#f9fafb',
                            borderRadius: '8px',
                            display: 'flex',
                            gap: '1rem',
                            counterIncrement: 'step-counter'
                          }}
                        >
                          <span style={{
                            minWidth: '32px',
                            height: '32px',
                            backgroundColor: '#22c55e',
                            color: 'white',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 'bold',
                            fontSize: '0.875rem'
                          }}>
                            {step.number}
                          </span>
                          <span style={{ color: '#374151', lineHeight: '1.7', flex: 1 }}>
                            {step.step}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <h2 style={{
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: '#1f2937',
                  marginBottom: '1rem'
                }}>
                  Instructions
                </h2>
                <div
                  style={{
                    color: '#374151',
                    lineHeight: '1.8',
                    backgroundColor: '#f9fafb',
                    padding: '1.5rem',
                    borderRadius: '8px'
                  }}
                  dangerouslySetInnerHTML={{ __html: details.instructions || 'No instructions available.' }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
};

export default RecipeDetailPage;
