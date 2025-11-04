import React, { useState } from 'react';
import { Sparkles, Clock, Users, ChefHat, MessageSquare, RefreshCw, Check } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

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

  // NEW: Feedback states
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackHistory, setFeedbackHistory] = useState([]);
  const [isRefining, setIsRefining] = useState(false);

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

  const handleGenerate = async () => {
    if (!ingredients.trim()) {
      toast.error('Please enter some ingredients');
      return;
    }

    setLoading(true);
    
    try {
      const requestData = {
        ingredients: ingredients.split(',').map(i => i.trim()).filter(Boolean),
        dietary_restrictions: selectedDietary,
        servings: servings,
        meal_type: mealType,
        cuisine_type: cuisineType
      };

      console.log('🚀 Sending request to backend:', requestData);

      const response = await axios.post(`${API}/recipes/generate-ai`, requestData, {
        timeout: 60000
      });

      console.log('✅ Recipe received from API:', response.data);
      setGeneratedRecipe(response.data);
      setFeedbackHistory([]); // Reset feedback history for new recipe
      toast.success('Recipe generated successfully!');
      
    } catch (error) {
      console.error('❌ Error generating recipe:', error);
      if (error.code === 'ECONNABORTED') {
        toast.error('Request took too long. Please try again.');
      } else {
        toast.error(error.response?.data?.detail || 'Failed to generate recipe');
      }
    } finally {
      setLoading(false);
    }
  };

  // REAL API CALL for refinement
  const handleRefineRecipe = async () => {
    if (!feedbackText.trim()) return;

    setIsRefining(true);
    
    try {
      console.log('🔄 Refining recipe with feedback:', feedbackText);
      
      const requestData = {
        original_recipe: generatedRecipe,
        feedback: feedbackText,
        feedback_history: feedbackHistory.map(item => item.feedback)
      };

      // REAL API CALL to backend
      const response = await axios.post(`${API}/recipes/refine-ai`, requestData, {
        timeout: 60000
      });

      console.log('✅ Refined recipe received:', response.data);
      
      // Update recipe with refined version
      setGeneratedRecipe(response.data);
      
      // Add to feedback history
      setFeedbackHistory(prev => [...prev, {
        feedback: feedbackText,
        timestamp: new Date()
      }]);
      
      setFeedbackText('');
      setShowFeedback(false);
      toast.success('Recipe refined successfully!');
      
    } catch (error) {
      console.error('❌ Error refining recipe:', error);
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
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex justify-center mb-4">
            <Sparkles size={48} className="text-green-200" />
          </div>
          <h1 className="text-5xl font-bold mb-4">AI Recipe Generator</h1>
          <p className="text-xl text-green-100 max-w-2xl mx-auto">
            Let AI create a custom recipe based on your preferences
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Input Form */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Tell us what you want</h2>
            
            {/* Ingredients Input */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Ingredients (optional)
              </label>
              <input
                type="text"
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                placeholder="e.g., chicken, spinach, cheese"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                onKeyPress={(e) => e.key === 'Enter' && handleGenerate()}
              />
              <p className="text-xs text-gray-500 mt-1">Separate with commas. Leave empty for surprise ingredients!</p>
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
                        ? 'bg-green-500 text-white shadow-md'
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
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none bg-white"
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
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none bg-white"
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
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              />
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-4 rounded-lg font-semibold text-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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

          {/* Right Panel - Generated Recipe with FULL Details */}
          <div className="bg-white rounded-2xl shadow-lg p-8 overflow-y-auto max-h-[900px]">
            {loading && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-gray-600 text-lg">Creating your perfect recipe with AI...</p>
              </div>
            )}

            {!loading && !generatedRecipe && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Sparkles size={80} className="text-gray-300 mb-4" />
                <h3 className="text-2xl font-semibold text-gray-700 mb-2">
                  Your AI-generated recipe will appear here
                </h3>
                <p className="text-gray-500">
                  Fill in your preferences and click Generate Recipe
                </p>
              </div>
            )}

            {!loading && generatedRecipe && (
              <div className="space-y-6">
                {/* Recipe Header */}
                <div>
                  <h3 className="text-3xl font-bold text-gray-900 mb-2">
                    {generatedRecipe.title}
                  </h3>
                  <div className="flex gap-4 text-gray-600 text-sm">
                    <span className="flex items-center gap-1">
                      <Clock size={16} />
                      Prep: {generatedRecipe.prep_time}min
                    </span>
                    <span className="flex items-center gap-1">
                      <ChefHat size={16} />
                      Cook: {generatedRecipe.cook_time}min
                    </span>
                    <span className="flex items-center gap-1">
                      <Users size={16} />
                      Serves {generatedRecipe.servings}
                    </span>
                  </div>
                </div>

                <img
                  src={generatedRecipe.image_url}
                  alt={generatedRecipe.title}
                  className="w-full h-48 object-cover rounded-lg"
                />

                {/* FULL Ingredients - NO TRUNCATION */}
                <div>
                  <h4 className="text-lg font-semibold mb-3 text-gray-900">Ingredients:</h4>
                  <ul className="space-y-2">
                    {generatedRecipe.ingredients.map((ingredient, index) => (
                      <li key={index} className="flex items-start gap-2 text-gray-700">
                        <span className="text-green-500 mt-1">•</span>
                        <span>{ingredient}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* FULL Instructions */}
                <div>
                  <h4 className="text-lg font-semibold mb-3 text-gray-900">Instructions:</h4>
                  <ol className="space-y-3">
                    {generatedRecipe.instructions.map((step, index) => (
                      <li key={index} className="flex gap-3 text-gray-700">
                        <span className="flex-shrink-0 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </span>
                        <span className="pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Nutrition */}
                {generatedRecipe.nutrition && (
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h4 className="font-semibold mb-3 text-gray-900">Nutrition Information:</h4>
                    <div className="grid grid-cols-4 gap-3 text-center">
                      {Object.entries(generatedRecipe.nutrition).map(([key, value]) => (
                        <div key={key}>
                          <div className="text-xl font-bold text-green-600">{value}</div>
                          <div className="text-xs text-gray-600 capitalize">{key}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Feedback Section */}
                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-3 text-gray-900 flex items-center gap-2">
                    <MessageSquare size={18} />
                    Refine this recipe
                  </h4>
                  
                  {/* Quick Feedback Buttons */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {quickFeedbacks.map((fb, index) => (
                      <button
                        key={index}
                        onClick={() => handleQuickFeedback(fb.text)}
                        disabled={isRefining}
                        className="px-3 py-2 bg-gray-50 hover:bg-green-50 border border-gray-200 rounded-lg text-sm transition-all text-left flex items-center gap-2 disabled:opacity-50"
                      >
                        <span>{fb.icon}</span>
                        <span className="text-gray-700">{fb.text}</span>
                      </button>
                    ))}
                  </div>

                  {/* Custom Feedback Button */}
                  <button
                    onClick={() => setShowFeedback(!showFeedback)}
                    disabled={isRefining}
                    className="w-full px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <MessageSquare size={16} />
                    {showFeedback ? 'Hide' : 'Custom Feedback'}
                  </button>

                  {/* Feedback Input Box */}
                  {showFeedback && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <textarea
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Tell AI what to change... e.g., 'Remove garlic, add more veggies, make it less oily'"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm resize-none"
                        rows={3}
                        disabled={isRefining}
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={handleRefineRecipe}
                          disabled={isRefining || !feedbackText.trim()}
                          className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                        >
                          {isRefining ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              Refining...
                            </>
                          ) : (
                            <>
                              <RefreshCw size={14} />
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
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Feedback History */}
                  {feedbackHistory.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-semibold text-gray-600">Previous refinements:</p>
                      {feedbackHistory.map((item, index) => (
                        <div key={index} className="text-xs bg-green-50 px-3 py-2 rounded-lg text-gray-700 flex items-start gap-2">
                          <Check size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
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