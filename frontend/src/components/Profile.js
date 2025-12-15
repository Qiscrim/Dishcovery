import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Heart, Clock, Trash2, Loader2, X, ChefHat, Users, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const Profile = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, token } = useAuth();
  
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

  useEffect(() => {
    if (!isAuthenticated) {
      toast.error('Please login to view your profile');
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchFavorites();
    }
  }, [isAuthenticated]);

  const fetchFavorites = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/favorites`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setFavorites(data);
      } else {
        throw new Error('Failed to fetch favorites');
      }
    } catch (error) {
      console.error('Error fetching favorites:', error);
      toast.error('Failed to load favorites');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (recipeId) => {
    try {
      const response = await fetch(`${API_URL}/auth/favorites/${recipeId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setFavorites(favorites.filter(fav => fav.recipe_id !== recipeId));
        toast.success('Removed from favorites');
        
        if (showModal && selectedRecipe?.recipe_id === recipeId) {
          setShowModal(false);
        }
      } else {
        throw new Error('Failed to remove');
      }
    } catch (error) {
      console.error('Error removing favorite:', error);
      toast.error('Failed to remove favorite');
    }
  };

  const fetchRecipeDetails = async (favorite) => {
    setLoadingDetails(true);
    setShowModal(true);
    setSelectedRecipe(favorite);

    try {
      if (favorite.source === 'ai' || favorite.source === 'fridge_ai' || favorite.source === 'ai_generated_from_confirmed') {
        const response = await fetch(`${API_URL}/recipes/${favorite.recipe_id}`);
        
        if (response.ok) {
          const details = await response.json();
          setSelectedRecipe({
            ...favorite,
            fullDetails: details
          });
        } else {
          throw new Error('Recipe not found in database');
        }
      } else if (favorite.source === 'spoonacular' || favorite.source === 'fridge_db') {
        const response = await fetch(`${API_URL}/spoonacular/recipe_details/${favorite.recipe_id}`);
        
        if (response.ok) {
          const details = await response.json();
          setSelectedRecipe({
            ...favorite,
            fullDetails: details,
            isSpoonacular: true
          });
        }
      }
    } catch (error) {
      console.error('Error fetching recipe details:', error);
      toast.error('Could not load full recipe details');
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedRecipe(null);
  };

  const stripHtml = (html) => {
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  const getSourceBadge = (source) => {
    const badges = {
      'ai': { label: 'AI Generated', color: 'bg-purple-100 text-purple-700', icon: Sparkles },
      'spoonacular': { label: 'Database', color: 'bg-blue-100 text-blue-700', icon: ChefHat },
      'fridge_ai': { label: 'Fridge AI', color: 'bg-green-100 text-green-700', icon: Sparkles },
      'fridge_db': { label: 'Database', color: 'bg-orange-100 text-orange-700', icon: ChefHat },
      'ai_generated_from_confirmed': { label: 'AI Generated', color: 'bg-purple-100 text-purple-700', icon: Sparkles }
    };
    return badges[source] || { label: source, color: 'bg-gray-100 text-gray-700', icon: ChefHat };
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 bg-amber-600">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
              <User className="text-white" size={48} />
            </div>
            <div>
              <h1 className="font-serif text-5xl font-bold text-white mb-2">
                {user?.username}
              </h1>
              <p className="text-xl text-orange-50 mb-4">{user?.email}</p>
              <div className="flex items-center gap-2 text-white">
                <Heart size={20} className="fill-white" />
                <span className="font-semibold text-lg">
                  {favorites.length} Saved Recipe{favorites.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h2 className="font-serif text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Heart className="text-red-500 fill-red-500" size={36} />
            Your Favorite Recipes
          </h2>
          <p className="text-gray-600 text-lg">All your saved recipes in one place</p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="animate-spin text-orange-600 mb-4" size={56} />
            <p className="text-gray-600 text-lg">Loading your favorites...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && favorites.length === 0 && (
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-16 text-center border border-white/20">
            <Heart className="text-gray-300 mx-auto mb-6" size={80} />
            <h3 className="font-serif text-3xl font-semibold text-gray-700 mb-4">
              No favorites yet
            </h3>
            <p className="text-gray-500 text-lg mb-8 max-w-md mx-auto">
              Start exploring recipes and save your favorites to see them here!
            </p>
            <button
              onClick={() => navigate('/ai-generator')}
              className="px-8 py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold text-lg hover:from-orange-600 hover:to-amber-600 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Discover Recipes
            </button>
          </div>
        )}

        {/* Favorites Grid */}
        {!loading && favorites.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {favorites.map((favorite) => {
              const badge = getSourceBadge(favorite.source);
              const BadgeIcon = badge.icon;
              
              return (
                <div
                  key={favorite.recipe_id}
                  className="group bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 border border-white/20"
                >
                  {/* Recipe Image */}
                  <div 
                    onClick={() => fetchRecipeDetails(favorite)}
                    className="relative h-56 overflow-hidden bg-gray-200"
                  >
                    {favorite.image_url ? (
                      <img
                        src={favorite.image_url}
                        alt={favorite.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Heart size={64} className="text-gray-400" />
                      </div>
                    )}
                    
                    {/* Source Badge */}
                    <div className="absolute top-3 right-3">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${badge.color} flex items-center gap-1 backdrop-blur-sm`}>
                        <BadgeIcon size={12} />
                        {badge.label}
                      </span>
                    </div>
                  </div>

                  {/* Recipe Info */}
                  <div className="p-6">
                    <h3 
                      onClick={() => fetchRecipeDetails(favorite)}
                      className="font-serif text-2xl font-semibold text-gray-900 mb-3 line-clamp-2 hover:text-orange-600 transition-colors"
                    >
                      {favorite.title}
                    </h3>

                    {/* Saved Date */}
                    {favorite.saved_at && (
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                        <Clock size={14} />
                        <span>
                          Saved {new Date(favorite.saved_at).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric', 
                            year: 'numeric' 
                          })}
                        </span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => fetchRecipeDetails(favorite)}
                        className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                      >
                        View Recipe
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveFavorite(favorite.recipe_id);
                        }}
                        className="px-4 py-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all"
                        title="Remove from favorites"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recipe Detail Modal */}
      {showModal && selectedRecipe && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-8 flex items-center justify-between z-10 rounded-t-3xl">
              <div className="flex-1 pr-4">
                <h2 className="font-serif text-3xl font-bold text-gray-900">
                  {selectedRecipe.title}
                </h2>
                {selectedRecipe.source && (
                  <div className="mt-2">
                    {(() => {
                      const badge = getSourceBadge(selectedRecipe.source);
                      const BadgeIcon = badge.icon;
                      return (
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
                          <BadgeIcon size={12} />
                          {badge.label}
                        </span>
                      );
                    })()}
                  </div>
                )}
              </div>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors flex-shrink-0"
              >
                <X size={28} />
              </button>
            </div>

            {/* Loading Details */}
            {loadingDetails && (
              <div className="p-16 flex flex-col items-center justify-center">
                <Loader2 className="animate-spin text-orange-600 mb-4" size={56} />
                <p className="text-gray-600 text-lg">Loading recipe details...</p>
              </div>
            )}

            {/* Modal Content */}
            {!loadingDetails && selectedRecipe.fullDetails && (
              <div className="p-8">
                {/* Recipe Image */}
                {(selectedRecipe.fullDetails.image_url || selectedRecipe.fullDetails.image) && (
                  <img
                    src={selectedRecipe.fullDetails.image_url || selectedRecipe.fullDetails.image}
                    alt={selectedRecipe.title}
                    className="w-full h-80 object-cover rounded-2xl mb-8 shadow-lg"
                  />
                )}

                {/* FOR AI RECIPES */}
                {!selectedRecipe.isSpoonacular && (
                  <>
                    {/* Recipe Metadata */}
                    <div className="flex items-center gap-8 mb-8 pb-8 border-b border-gray-200">
                      {selectedRecipe.fullDetails.prep_time && (
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                            <Clock size={24} className="text-white" />
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-900">{selectedRecipe.fullDetails.prep_time}</div>
                            <div className="text-sm text-gray-600">Prep (min)</div>
                          </div>
                        </div>
                      )}
                      {selectedRecipe.fullDetails.cook_time && (
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                            <ChefHat size={24} className="text-white" />
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-900">{selectedRecipe.fullDetails.cook_time}</div>
                            <div className="text-sm text-gray-600">Cook (min)</div>
                          </div>
                        </div>
                      )}
                      {selectedRecipe.fullDetails.servings && (
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                            <Users size={24} className="text-white" />
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-900">{selectedRecipe.fullDetails.servings}</div>
                            <div className="text-sm text-gray-600">Servings</div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Ingredients */}
                    {selectedRecipe.fullDetails.ingredients && (
                      <div className="mb-8">
                        <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Ingredients</h3>
                        <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-100">
                          <ul className="space-y-3">
                            {selectedRecipe.fullDetails.ingredients.map((ing, idx) => (
                              <li key={idx} className="flex items-start gap-3 text-gray-700 text-lg">
                                <span className="text-orange-500 mt-1 text-xl">•</span>
                                <span>{ing}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Instructions */}
                    {selectedRecipe.fullDetails.instructions && (
                      <div className="mb-8">
                        <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Instructions</h3>
                        <ol className="space-y-4">
                          {selectedRecipe.fullDetails.instructions.map((step, idx) => (
                            <li key={idx} className="flex gap-4">
                              <span className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-500 text-white rounded-full flex items-center justify-center font-semibold shadow-md">
                                {idx + 1}
                              </span>
                              <span className="text-gray-700 text-lg pt-0.5">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Nutrition */}
                    {selectedRecipe.fullDetails.nutrition && (
                      <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-6 rounded-2xl border border-orange-100">
                        <h4 className="font-serif text-xl font-semibold mb-4 text-gray-900">Nutrition Information</h4>
                        <div className="grid grid-cols-4 gap-4 text-center">
                          {Object.entries(selectedRecipe.fullDetails.nutrition).map(([key, value]) => (
                            <div key={key}>
                              <div className="text-2xl font-bold text-orange-600">{value}</div>
                              <div className="text-xs text-gray-600 capitalize mt-1">{key}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* FOR SPOONACULAR RECIPES */}
                {selectedRecipe.isSpoonacular && (
                  <>
                    {/* Recipe Metadata */}
                    <div className="flex items-center gap-8 mb-8 pb-8 border-b border-gray-200">
                      {selectedRecipe.fullDetails.readyInMinutes > 0 && (
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                            <Clock size={24} className="text-white" />
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-900">{selectedRecipe.fullDetails.readyInMinutes}</div>
                            <div className="text-sm text-gray-600">minutes</div>
                          </div>
                        </div>
                      )}
                      {selectedRecipe.fullDetails.servings > 0 && (
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                            <Users size={24} className="text-white" />
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-900">{selectedRecipe.fullDetails.servings}</div>
                            <div className="text-sm text-gray-600">servings</div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Summary */}
                    {selectedRecipe.fullDetails.summary && (
                      <div className="mb-8">
                        <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">About This Recipe</h3>
                        <p className="text-gray-600 leading-relaxed text-lg">
                          {stripHtml(selectedRecipe.fullDetails.summary)}
                        </p>
                      </div>
                    )}

                    {/* Ingredients */}
                    {selectedRecipe.fullDetails.extendedIngredients && (
                      <div className="mb-8">
                        <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Ingredients</h3>
                        <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-100">
                          <ul className="space-y-3">
                            {selectedRecipe.fullDetails.extendedIngredients.map((ing, idx) => (
                              <li key={idx} className="flex items-center gap-3 text-gray-700 text-lg">
                                <span className="w-2 h-2 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex-shrink-0"></span>
                                <span>{ing.original}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Instructions */}
                    {selectedRecipe.fullDetails.instructions && (
                      <div>
                        <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Instructions</h3>
                        <div className="prose prose-orange prose-lg max-w-none">
                          <div 
                            className="text-gray-600 leading-relaxed"
                            dangerouslySetInnerHTML={{ __html: selectedRecipe.fullDetails.instructions }}
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* If no details could be loaded */}
            {!loadingDetails && !selectedRecipe.fullDetails && (
              <div className="p-8 text-center py-16">
                <ChefHat className="text-gray-300 mx-auto mb-4" size={64} />
                <p className="text-gray-600 mb-4 text-lg">
                  Could not load recipe details.
                </p>
                <p className="text-sm text-gray-500">
                  The recipe may have been deleted from the database.
                </p>
              </div>
            )}

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gradient-to-r from-orange-500 to-amber-500 border-t border-white/20 p-6 rounded-b-3xl">
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    handleRemoveFavorite(selectedRecipe.recipe_id);
                  }}
                  className="px-6 py-4 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all flex items-center gap-2"
                >
                  <Trash2 size={20} />
                  Remove from Favorites
                </button>
                <button
                  onClick={closeModal}
                  className="flex-1 py-4 bg-white text-orange-600 rounded-xl font-bold text-lg hover:bg-orange-50 transition-all shadow-lg hover:shadow-xl"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;