import React, { useState } from 'react';
import { Sparkles, Clock, Users, ChefHat, MessageSquare, RefreshCw, Check, AlertTriangle } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';
import FavoriteButton from './FavoriteButton';
import { parseAndValidateIngredients, getValidationErrorMessage } from '../utils/ingredientValidator';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';
const API = `${BACKEND_URL}/api`;

const AIRecipeGenerator = () => {
  const [ingredients, setIngredients] = useState('');
  const [selectedDietary, setSelectedDietary] = useState([]);
  const [servings, setServings] = useState(4);
  const [mealType, setMealType] = useState('');
  const [cuisineType, setCuisineType] = useState('');
  const [generatedRecipe, setGeneratedRecipe] = useState(null);
  const [loading, setLoading] = useState(false);

  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackHistory, setFeedbackHistory] = useState([]);
  const [isRefining, setIsRefining] = useState(false);

  // NEW: Validation state
  const [validationErrors, setValidationErrors] = useState([]);
  const [showValidationWarning, setShowValidationWarning] = useState(false);

  const dietaryOptions = [
    { value: 'vegetarian', label: 'Vegetarian' },
    { value: 'vegan', label: 'Vegan' },
    { value: 'gluten-free', label: 'Gluten-Free' },
    { value: 'dairy-free', label: 'Dairy-Free' },
    { value: 'keto', label: 'Keto' },
    { value: 'low-carb', label: 'Low-Carb' },
    { value: 'high-protein', label: 'High-Protein' },
    { value: 'paleo', label: 'Paleo' },
    { value: 'mediterranean', label: 'Mediterranean' }
  ];

  const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'];
  const cuisineTypes = ['Any cuisine', 'Italian', 'Mexican', 'Chinese', 'Indian', 'Thai', 'Japanese', 'Mediterranean', 'American'];

  const quickFeedbacks = [
    { text: "Make it vegetarian", icon: "🌱" },
    { text: "Reduce cooking time", icon: "⚡" },
    { text: "Less spicy", icon: "🌶️" },
    { text: "Simpler recipe", icon: "✨" },
    { text: "More protein", icon: "💪" },
    { text: "Dairy-free", icon: "🥛" }
  ];

  const toggleDietary = (value) => {
    setSelectedDietary(prev =>
      prev.includes(value)
        ? prev.filter(item => item !== value)
        : [...prev, value]
    );
  };

  // NEW: Validate ingredients on input change
  const handleIngredientsChange = (e) => {
    const value = e.target.value;
    setIngredients(value);
    
    // Clear validation errors when input changes
    if (validationErrors.length > 0) {
      setValidationErrors([]);
      setShowValidationWarning(false);
    }
  };

// UPDATE validateBeforeGenerate to be MORE STRICT:
const validateBeforeGenerate = () => {
  if (!ingredients.trim()) {
    // Empty is OK - AI can generate without specific ingredients
    return { isValid: true, validIngredients: [] };
  }

  const validation = parseAndValidateIngredients(ingredients);
  
  // STRICT CHECK: If ANY invalid ingredients found, BLOCK
  if (validation.invalid.length > 0) {
    setValidationErrors(validation.invalid);
    setShowValidationWarning(true);
    
    // Show detailed error
    const invalidList = validation.invalid.map(i => i.ingredient).join(', ');
    toast.error(`Invalid ingredients detected: ${invalidList}`, {
      duration: 5000,
      description: 'Please remove non-food items. Only real food ingredients are allowed.'
    });
    
    return { isValid: false, validIngredients: validation.valid };
  }
  
  // If user entered text but NO valid ingredients found
  if (validation.valid.length === 0) {
    toast.error('No valid food ingredients found', {
      description: 'Please enter real ingredients like chicken, tomatoes, pasta, cheese, etc.'
    });
    return { isValid: false, validIngredients: [] };
  }
  
  return { isValid: true, validIngredients: validation.valid };
};

// Key changes in AIRecipeGenerator.js handleGenerate function:

const handleGenerate = async () => {
  // NEW: Strict validation - BLOCK if any invalid ingredients
  const { isValid, validIngredients } = validateBeforeGenerate();
  
  if (!isValid) {
    // Validation already showed error toast
    return; // STOP HERE - Don't proceed to API
  }

  // NEW: If user entered ingredients, ensure we have at least ONE valid ingredient
  if (ingredients.trim() && validIngredients.length === 0) {
    toast.error('No valid food ingredients found. Please enter real ingredients like chicken, tomatoes, pasta, etc.');
    return; // STOP
  }

  setLoading(true);
  setValidationErrors([]);
  setShowValidationWarning(false);
  
  try {
    const requestData = {
      // NEW: Only send validated ingredients (or empty array if none entered)
      ingredients: validIngredients.length > 0 ? validIngredients : [],
      dietary_restrictions: selectedDietary,
      servings: servings,
      meal_type: mealType,
      cuisine_type: cuisineType
    };

    const response = await axios.post(`${API}/recipes/generate-ai`, requestData, {
      timeout: 60000
    });

    setGeneratedRecipe(response.data);
    setFeedbackHistory([]);
    toast.success('Recipe generated successfully!');
    
  } catch (error) {
    console.error('Error generating recipe:', error);
    if (error.code === 'ECONNABORTED') {
      toast.error('Request took too long. Please try again.');
    } else {
      toast.error(error.response?.data?.detail || 'Failed to generate recipe');
    }
  } finally {
    setLoading(false);
  }
};


  const handleRefineRecipe = async () => {
    if (!feedbackText.trim()) return;

    setIsRefining(true);
    
    try {
      const requestData = {
        original_recipe: generatedRecipe,
        feedback: feedbackText,
        feedback_history: feedbackHistory.map(item => item.feedback)
      };

      const response = await axios.post(`${API}/recipes/refine-ai`, requestData, {
        timeout: 60000
      });

      setGeneratedRecipe(response.data);
      
      setFeedbackHistory(prev => [...prev, {
        feedback: feedbackText,
        timestamp: new Date()
      }]);
      
      setFeedbackText('');
      setShowFeedback(false);
      toast.success('Recipe refined successfully!');
      
    } catch (error) {
      console.error('Error refining recipe:', error);
      toast.error(error.response?.data?.detail || 'Failed to refine recipe');
    } finally {
      setIsRefining(false);
    }
  };

  const handleQuickFeedback = (feedbackText) => {
    setFeedbackText(feedbackText);
    setShowFeedback(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 bg-amber-600">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
              <Sparkles size={32} className="text-white" />
            </div>
          </div>
          <h1 className="font-serif text-5xl font-bold text-white mb-4">
            AI Recipe Generator
          </h1>
          <p className="text-xl text-orange-50 max-w-2xl mx-auto">
            Let AI create a custom recipe based on your preferences and available ingredients
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Input Form */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-white/20">
            <h2 className="font-serif text-3xl font-bold text-gray-900 mb-6">Tell us what you want</h2>
            
            {/* Ingredients Input */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Ingredients
              </label>
              <input
                type="text"
                value={ingredients}
                onChange={handleIngredientsChange}
                placeholder="e.g., chicken, spinach, cheese"
                className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-4 transition-all duration-200 outline-none ${
                  validationErrors.length > 0 
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100' 
                    : 'border-gray-200 focus:border-orange-500 focus:ring-orange-100'
                }`}
                onKeyPress={(e) => e.key === 'Enter' && handleGenerate()}
              />
              <p className="text-xs text-gray-500 mt-1">Separate with commas. Leave empty for surprise ingredients!</p>
              
              {/* NEW: Validation Error Display */}
              {showValidationWarning && validationErrors.length > 0 && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-start gap-2">
                    <AlertTriangle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-red-700">Invalid ingredients detected:</p>
                      <ul className="mt-1 space-y-1">
                        {validationErrors.map((err, idx) => (
                          <li key={idx} className="text-sm text-red-600">
                            • {err.ingredient} - {err.reason}
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-red-500 mt-2">
                        Please remove non-food items and try again.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dietary Restrictions */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Dietary Restrictions
              </label>
              <div className="flex flex-wrap gap-2">
                {dietaryOptions.map(option => (
                  <button
                    key={option.value}
                    onClick={() => toggleDietary(option.value)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedDietary.includes(option.value)
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Cuisine Type */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Cuisine Type
              </label>
              <select
                value={cuisineType}
                onChange={(e) => setCuisineType(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all duration-200 outline-none bg-white"
              >
                {cuisineTypes.map(cuisine => (
                  <option key={cuisine} value={cuisine}>{cuisine}</option>
                ))}
              </select>
            </div>

            {/* Meal Type */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Meal Type
              </label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all duration-200 outline-none bg-white"
              >
                <option value="">Any meal</option>
                {mealTypes.map(meal => (
                  <option key={meal} value={meal}>{meal}</option>
                ))}
              </select>
            </div>

            {/* Servings */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Users size={18} />
                Servings
              </label>
              <input
                type="number"
                min="1"
                max="12"
                value={servings}
                onChange={(e) => setServings(parseInt(e.target.value) || 1)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all duration-200 outline-none"
              />
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white py-4 rounded-xl font-semibold text-lg hover:from-orange-600 hover:to-amber-600 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transform hover:-translate-y-0.5"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Generating with AI...
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  Generate Recipe
                </>
              )}
            </button>
          </div>

          {/* Right Panel - Generated Recipe */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-8 overflow-y-auto max-h-[900px] border border-white/20">
            {loading && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-gray-600 text-lg">Creating your perfect recipe with AI...</p>
              </div>
            )}

            {!loading && !generatedRecipe && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center mb-6">
                  <Sparkles size={48} className="text-orange-600" />
                </div>
                <h3 className="font-serif text-3xl font-semibold text-gray-700 mb-4">
                  Your AI-generated recipe will appear here
                </h3>
                <p className="text-gray-500 text-lg">
                  Fill in your preferences and click Generate Recipe
                </p>
              </div>
            )}

            {!loading && generatedRecipe && (
              <div className="space-y-6">
                {/* Recipe Header */}
                <div>
                  {/* Keep the purple AI Generated badge */}
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full mb-4">
                    <Sparkles size={14} className="text-purple-600" />
                    <span className="text-xs font-semibold text-purple-700">AI Generated</span>
                  </div>
                  <h3 className="font-serif text-4xl font-bold text-gray-900 mb-3">
                    {generatedRecipe.title}
                  </h3>
                  <div className="flex flex-wrap gap-4 text-gray-600 mb-4">
                    <span className="flex items-center gap-2 bg-gradient-to-br from-orange-50 to-amber-50 px-3 py-1 rounded-lg">
                      <Clock size={16} />
                      Prep: {generatedRecipe.prep_time}min
                    </span>
                    <span className="flex items-center gap-2 bg-gradient-to-br from-orange-50 to-amber-50 px-3 py-1 rounded-lg">
                      <ChefHat size={16} />
                      Cook: {generatedRecipe.cook_time}min
                    </span>
                    <span className="flex items-center gap-2 bg-gradient-to-br from-orange-50 to-amber-50 px-3 py-1 rounded-lg">
                      <Users size={16} />
                      Serves {generatedRecipe.servings}
                    </span>
                  </div>
                  <FavoriteButton 
                    recipe={{
                      id: generatedRecipe.id || `ai-${Date.now()}`,
                      title: generatedRecipe.title,
                      image_url: generatedRecipe.image_url,
                      source: "ai"
                    }}
                  />
                </div>

                <img
                  src={generatedRecipe.image_url}
                  alt={generatedRecipe.title}
                  className="w-full h-56 object-cover rounded-xl shadow-lg"
                />

                {/* Ingredients */}
                <div>
                  <h4 className="font-serif text-2xl font-semibold mb-4 text-gray-900">Ingredients</h4>
                  <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4 border border-orange-100">
                    <ul className="space-y-2">
                      {generatedRecipe.ingredients.map((ingredient, index) => (
                        <li key={index} className="flex items-start gap-3 text-gray-700">
                          <span className="text-orange-500 mt-1 text-xl">•</span>
                          <span className="text-lg">{ingredient}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Instructions */}
                <div>
                  <h4 className="font-serif text-2xl font-semibold mb-4 text-gray-900">Instructions</h4>
                  <ol className="space-y-4">
                    {generatedRecipe.instructions.map((step, index) => (
                      <li key={index} className="flex gap-4">
                        <span className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-500 text-white rounded-full flex items-center justify-center font-semibold shadow-md">
                          {index + 1}
                        </span>
                        <span className="text-gray-700 text-lg pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Nutrition */}
                {generatedRecipe.nutrition && (
                  <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-6 rounded-xl border border-orange-100">
                    <h4 className="font-serif text-xl font-semibold mb-4 text-gray-900">Nutrition Information</h4>
                    <div className="grid grid-cols-4 gap-4 text-center">
                      {Object.entries(generatedRecipe.nutrition).map(([key, value]) => (
                        <div key={key}>
                          <div className="text-2xl font-bold text-orange-600">{value}</div>
                          <div className="text-xs text-gray-600 capitalize mt-1">{key}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Feedback Section */}
                <div className="border-t border-gray-200 pt-6">
                  <h4 className="font-serif text-xl font-semibold mb-4 text-gray-900 flex items-center gap-2">
                    <MessageSquare size={20} />
                    Refine this recipe
                  </h4>
                  
                  {/* Quick Feedback Buttons */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {quickFeedbacks.map((fb, index) => (
                      <button
                        key={index}
                        onClick={() => handleQuickFeedback(fb.text)}
                        disabled={isRefining}
                        className="px-4 py-3 bg-white hover:bg-gradient-to-br hover:from-orange-50 hover:to-amber-50 border border-gray-200 hover:border-orange-200 rounded-xl text-sm transition-all text-left flex items-center gap-2 disabled:opacity-50 shadow-sm hover:shadow-md"
                      >
                        <span className="text-xl">{fb.icon}</span>
                        <span className="text-gray-700 font-medium">{fb.text}</span>
                      </button>
                    ))}
                  </div>

                  {/* Custom Feedback Button */}
                  <button
                    onClick={() => setShowFeedback(!showFeedback)}
                    disabled={isRefining}
                    className="w-full px-4 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                  >
                    <MessageSquare size={18} />
                    {showFeedback ? 'Hide Custom Feedback' : 'Custom Feedback'}
                  </button>

                  {/* Feedback Input Box */}
                  {showFeedback && (
                    <div className="mt-4 p-4 bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl border border-orange-100">
                      <textarea
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Tell AI what to change... e.g., 'Remove garlic, add more veggies, make it less oily'"
                        className="w-full px-4 py-3 border-2 border-orange-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none resize-y"
                        rows={3}
                        disabled={isRefining}
                      />
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={handleRefineRecipe}
                          disabled={isRefining || !feedbackText.trim()}
                          className="flex-1 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium shadow-md"
                        >
                          {isRefining ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              Refining...
                            </>
                          ) : (
                            <>
                              <RefreshCw size={16} />
                              Refine Recipe
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setShowFeedback(false);
                            setFeedbackText('');
                          }}
                          disabled={isRefining}
                          className="px-6 py-2 bg-white border-2 border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 font-medium disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Feedback History */}
                  {feedbackHistory.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-semibold text-gray-600 uppercase">Previous refinements:</p>
                      {feedbackHistory.map((item, index) => (
                        <div key={index} className="text-sm bg-gradient-to-br from-green-50 to-emerald-50 px-4 py-2 rounded-xl text-gray-700 flex items-start gap-2 border border-green-100">
                          <Check size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{item.feedback}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIRecipeGenerator;