import React, { useState } from 'react';
import { Search, Clock, Users, ChefHat, X, Loader2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import FavoriteButton from './FavoriteButton';
import { parseAndValidateIngredients, getValidationErrorMessage } from '../utils/ingredientValidator';

const SearchRecipe = () => {
  const [ingredients, setIngredients] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // NEW: Validation state
  const [validationErrors, setValidationErrors] = useState([]);
  const [showValidationWarning, setShowValidationWarning] = useState(false);

  // NEW: Handle ingredients change with validation reset
  const handleIngredientsChange = (e) => {
    const value = e.target.value;
    setIngredients(value);
    
    // Clear validation errors when input changes
    if (validationErrors.length > 0) {
      setValidationErrors([]);
      setShowValidationWarning(false);
    }
  };

  // NEW: Validate before search
  const validateBeforeSearch = () => {
    if (!ingredients.trim()) {
      toast.error('Please enter at least one ingredient');
      return { isValid: false, validIngredients: [] };
    }

    const validation = parseAndValidateIngredients(ingredients);
    
    if (validation.invalid.length > 0) {
      setValidationErrors(validation.invalid);
      setShowValidationWarning(true);
      
      // Show toast with invalid items
      const errorMsg = getValidationErrorMessage(validation);
      toast.error(errorMsg, {
        duration: 5000,
        description: 'Please use only food ingredients'
      });
      
      return { isValid: false, validIngredients: validation.valid };
    }
    
    if (validation.valid.length === 0) {
      toast.error('No valid ingredients found');
      return { isValid: false, validIngredients: [] };
    }
    
    return { isValid: true, validIngredients: validation.valid };
  };

  const handleSearch = async () => {
    // Validate ingredients first
    const { isValid, validIngredients } = validateBeforeSearch();
    
    if (!isValid) {
      return; // Stop if validation fails
    }

    setLoading(true);
    setValidationErrors([]);
    setShowValidationWarning(false);

    try {
      const response = await fetch('http://localhost:8000/api/spoonacular/generate_recipes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ingredients: validIngredients.join(', '),
          filters: []
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch recipes');
      }

      const data = await response.json();
      setRecipes(data.recipes || []);
      
      if (data.recipes && data.recipes.length > 0) {
        toast.success(`Found ${data.recipes.length} recipes!`);
      } else {
        toast.info('No recipes found. Try different ingredients.');
      }
    } catch (error) {
      console.error('Error fetching recipes:', error);
      toast.error('Failed to search recipes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipeDetails = async (recipeId) => {
    setLoadingDetails(true);
    try {
      const response = await fetch(`http://localhost:8000/api/spoonacular/recipe_details/${recipeId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch recipe details');
      }

      const details = await response.json();
      return details;
    } catch (error) {
      console.error('Error fetching recipe details:', error);
      toast.error('Failed to load recipe details');
      return null;
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleRecipeClick = async (recipe) => {
    setShowModal(true);
    setSelectedRecipe(recipe);
    
    const details = await fetchRecipeDetails(recipe.id);
    if (details) {
      setSelectedRecipe(details);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 bg-amber-600">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
              <Search className="text-white" size={32} />
            </div>
          </div>
          <h1 className="font-serif text-5xl font-bold text-white mb-4">
            Search Recipes by Ingredients
          </h1>
          <p className="text-xl text-orange-50 max-w-2xl mx-auto">
            Enter your ingredients and discover thousands of real recipes from Spoonacular
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Search Box */}
        <div className="max-w-3xl mx-auto mb-12">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Your Ingredients
            </label>
            <p className="text-sm text-gray-500 mb-4">
              Enter ingredients separated by commas (e.g., chicken, tomatoes, garlic)
            </p>
            <div className="flex gap-3">
              <input
                type="text"
                value={ingredients}
                onChange={handleIngredientsChange}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="e.g., chicken, tomatoes, garlic, pasta"
                className={`flex-1 px-4 py-3 border-2 rounded-xl focus:ring-4 outline-none text-gray-800 bg-white ${
                  validationErrors.length > 0 
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100' 
                    : 'border-gray-200 focus:border-orange-500 focus:ring-orange-100'
                }`}
              />
              <button
                onClick={handleSearch}
                disabled={loading}
                className="px-8 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search size={20} />
                    Search
                  </>
                )}
              </button>
            </div>

            {/* NEW: Validation Error Display */}
            {showValidationWarning && validationErrors.length > 0 && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-red-700">Invalid ingredients detected:</p>
                    <ul className="mt-2 space-y-1">
                      {validationErrors.map((err, idx) => (
                        <li key={idx} className="text-sm text-red-600 flex items-center gap-2">
                          <XCircle size={14} />
                          <span><strong>{err.ingredient}</strong> - {err.reason}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-red-500 mt-3">
                      Please remove non-food items and try again with valid ingredients like: chicken, tomatoes, cheese, pasta, etc.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recipe Results */}
        {recipes.length > 0 && (
          <div>
            <h2 className="font-serif text-4xl font-bold text-gray-900 mb-8">
              Found {recipes.length} Recipes
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {recipes.map((recipe) => (
                <div
                  key={recipe.id}
                  onClick={() => handleRecipeClick(recipe)}
                  className="group bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 border border-white/20"
                >
                  <div className="relative h-56 overflow-hidden bg-gray-200">
                    {recipe.image ? (
                      <img
                        src={recipe.image}
                        alt={recipe.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ChefHat size={64} className="text-gray-400" />
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4 line-clamp-2">
                      {recipe.title}
                    </h3>

                    <div className="flex items-center gap-4 mb-6">
                      {recipe.usedIngredientCount > 0 && (
                        <div className="flex items-center gap-2 text-sm">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                            <CheckCircle2 size={16} className="text-green-600" />
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">{recipe.usedIngredientCount}</div>
                            <div className="text-xs text-gray-600">Match</div>
                          </div>
                        </div>
                      )}
                      {recipe.missedIngredientCount > 0 && (
                        <div className="flex items-center gap-2 text-sm">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                            <XCircle size={16} className="text-red-600" />
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">{recipe.missedIngredientCount}</div>
                            <div className="text-xs text-gray-600">Missing</div>
                          </div>
                        </div>
                      )}
                    </div>

                    <button className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5">
                      View Recipe
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && recipes.length === 0 && (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-white/90 backdrop-blur-sm rounded-full mb-6 shadow-lg border border-white/20">
              <Search size={48} className="text-gray-400" />
            </div>
            <h3 className="font-serif text-3xl font-semibold text-gray-700 mb-4">
              No recipes yet
            </h3>
            <p className="text-xl text-gray-500 max-w-md mx-auto">
              Enter your ingredients above to start searching for delicious recipes
            </p>
          </div>
        )}
      </div>

      {/* Recipe Detail Modal - WITH NUTRITION ADDED */}
      {showModal && selectedRecipe && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-8 flex items-center justify-between z-10 rounded-t-3xl">
              <h2 className="font-serif text-3xl font-bold text-gray-900 pr-8">
                {selectedRecipe.title}
              </h2>
              <div className="flex items-center gap-2">
                <FavoriteButton 
                  recipe={{
                    id: selectedRecipe.id.toString(),
                    title: selectedRecipe.title,
                    image_url: selectedRecipe.image,
                    source: "spoonacular"
                  }}
                />
                <button
                  onClick={closeModal}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X size={28} />
                </button>
              </div>
            </div>

            {loadingDetails && (
              <div className="p-16 flex flex-col items-center justify-center">
                <Loader2 className="animate-spin text-orange-600 mb-4" size={56} />
                <p className="text-gray-600 text-lg">Loading recipe details...</p>
              </div>
            )}

            {/* Modal Content */}
            {!loadingDetails && (
              <div className="p-8">
                {/* Recipe Image */}
                {selectedRecipe.image && (
                  <img
                    src={selectedRecipe.image}
                    alt={selectedRecipe.title}
                    className="w-full h-80 object-cover rounded-2xl mb-8 shadow-lg"
                  />
                )}

                {/* Recipe Metadata */}
                <div className="flex items-center gap-8 mb-8 pb-8 border-b border-gray-200">
                  {selectedRecipe.readyInMinutes > 0 && (
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                        <Clock size={24} className="text-white" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900">{selectedRecipe.readyInMinutes}</div>
                        <div className="text-sm text-gray-600">minutes</div>
                      </div>
                    </div>
                  )}
                  {selectedRecipe.servings > 0 && (
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                        <Users size={24} className="text-white" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900">{selectedRecipe.servings}</div>
                        <div className="text-sm text-gray-600">servings</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Summary */}
                {selectedRecipe.summary && (
                  <div className="mb-8">
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">About This Recipe</h3>
                    <p className="text-gray-600 leading-relaxed text-lg">
                      {stripHtml(selectedRecipe.summary)}
                    </p>
                  </div>
                )}

                {/* Nutrition Section - NEW */}
                {selectedRecipe.nutrition && selectedRecipe.nutrition.nutrients && (
                  <div className="mb-8">
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Nutrition Information</h3>
                    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-100">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {selectedRecipe.nutrition.nutrients
                          .filter(n => ['Calories', 'Protein', 'Fat', 'Carbohydrates', 'Sugar', 'Sodium', 'Fiber', 'Cholesterol'].includes(n.name))
                          .slice(0, 8)
                          .map((nutrient, idx) => (
                            <div key={idx} className="bg-white rounded-xl p-4 text-center border border-orange-200">
                              <div className="text-2xl font-bold text-orange-600">
                                {Math.round(nutrient.amount)}{nutrient.unit}
                              </div>
                              <div className="text-xs text-gray-600 font-semibold mt-1">{nutrient.name}</div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Ingredients */}
                {selectedRecipe.extendedIngredients && selectedRecipe.extendedIngredients.length > 0 && (
                  <div className="mb-8">
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Ingredients</h3>
                    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-100">
                      <ul className="space-y-3">
                        {selectedRecipe.extendedIngredients.map((ing, idx) => (
                          <li key={idx} className="flex items-center gap-3 text-gray-700 text-lg">
                            <span className="w-2 h-2 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex-shrink-0"></span>
                            <span>
                              {ing.original || `${ing.amount} ${ing.unit} ${ing.name}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Instructions */}
                {selectedRecipe.instructions && (
                  <div>
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Instructions</h3>
                    <div className="prose prose-orange prose-lg max-w-none">
                      <div 
                        className="text-gray-600 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: selectedRecipe.instructions }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gradient-to-r from-orange-500 to-amber-500 border-t border-white/20 p-6 rounded-b-3xl">
              <button
                onClick={closeModal}
                className="w-full py-4 bg-white text-orange-600 rounded-xl font-bold text-lg hover:bg-orange-50 transition-all shadow-lg hover:shadow-xl"
              >
                Close Recipe
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchRecipe;