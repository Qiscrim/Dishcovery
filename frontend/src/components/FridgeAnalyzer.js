import React, { useState } from 'react';
import FavoriteButton from './FavoriteButton';
import { Camera, Upload, Sparkles, X, Clock, Users, ChefHat, AlertCircle, Check, Edit2, Plus, Trash2, Loader2, CheckCircle2, XCircle, MessageSquare, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const FridgeAnalyzer = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzedRecipe, setAnalyzedRecipe] = useState(null);
  const [databaseRecipes, setDatabaseRecipes] = useState([]);
  const [selectedDbRecipe, setSelectedDbRecipe] = useState(null);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [loadingRecipeDetails, setLoadingRecipeDetails] = useState(false);
  const [detectedIngredients, setDetectedIngredients] = useState([]);
  const [confirmedIngredients, setConfirmedIngredients] = useState([]);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [newIngredient, setNewIngredient] = useState('');
  const [error, setError] = useState(null);
  const [recipeSource, setRecipeSource] = useState('ai');
  const [currentStep, setCurrentStep] = useState(1);

  // NEW: Feedback/Refinement state (similar to AIRecipeGenerator)
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackHistory, setFeedbackHistory] = useState([]);
  const [isRefining, setIsRefining] = useState(false);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

  const steps = [
    { number: 1, label: 'Upload Photo', icon: Upload },
    { number: 2, label: 'Detect Ingredients', icon: Camera },
    { number: 3, label: 'Confirm & Edit', icon: Check },
    { number: 4, label: 'Get Recipe', icon: ChefHat }
  ];

  // Quick feedback options for fridge recipes
  const quickFeedbacks = [
    { text: "Make it vegetarian", icon: "🌱" },
    { text: "Reduce cooking time", icon: "⚡" },
    { text: "Less spicy", icon: "🌶️" },
    { text: "Simpler recipe", icon: "✨" },
    { text: "More protein", icon: "💪" },
    { text: "Use fewer ingredients", icon: "📝" }
  ];

  // Helper function to get confidence color
  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.9) return 'text-green-600 bg-green-50 border-green-200';
    if (confidence >= 0.7) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-orange-600 bg-orange-50 border-orange-200';
  };

  // Helper function to get confidence label
  const getConfidenceLabel = (confidence) => {
    if (confidence >= 0.9) return 'High';
    if (confidence >= 0.7) return 'Good';
    return 'Low';
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image size should be less than 10MB');
        return;
      }

      setSelectedImage(file);
      setError(null);
      setCurrentStep(2);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) {
      toast.error('Please select an image first');
      return;
    }

    setLoading(true);
    setAnalyzedRecipe(null);
    setDatabaseRecipes([]);
    setDetectedIngredients([]);
    setConfirmedIngredients([]);
    setShowConfirmation(false);
    setError(null);
    // Reset feedback state
    setFeedbackHistory([]);
    setFeedbackText('');
    setShowFeedback(false);

    try {
      const formData = new FormData();
      formData.append('file', selectedImage);

      const response = await fetch(`${API_URL}/recipes/detect-ingredients`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to analyze image');
      }

      const data = await response.json();

      if (data.detected_ingredients && data.detected_ingredients.length > 0) {
        const autoConfirmed = data.detected_ingredients.map(ing => ({
          ...ing,
          confirmed: true
        }));
        setConfirmedIngredients(autoConfirmed);
        setShowConfirmation(true);
        setCurrentStep(3);
        toast.success(`Detected ${autoConfirmed.length} ingredients!`);
      } else {
        toast.info('No ingredients detected. Try a clearer photo.');
      }

    } catch (err) {
      console.error('Error analyzing fridge:', err);
      toast.error(err.message || 'Failed to analyze image. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveConfirmed = (index) => {
    setConfirmedIngredients(confirmedIngredients.filter((_, i) => i !== index));
  };

  const handleEditConfirmed = (index) => {
    setEditingIndex(index);
    setEditValue(confirmedIngredients[index].name);
  };

  const handleSaveEdit = (index) => {
    if (editValue.trim()) {
      const updated = [...confirmedIngredients];
      updated[index] = { ...updated[index], name: editValue.trim() };
      setConfirmedIngredients(updated);
    }
    setEditingIndex(null);
    setEditValue('');
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditValue('');
  };

  const handleAddIngredient = () => {
    if (newIngredient.trim()) {
      setConfirmedIngredients([
        ...confirmedIngredients,
        { name: newIngredient.trim(), confidence: 1.0, confirmed: true, manual: true }
      ]);
      setNewIngredient('');
    }
  };

  const handleGenerateRecipe = async () => {
    if (confirmedIngredients.length === 0) {
      toast.error('Please confirm at least one ingredient');
      return;
    }

    setLoading(true);
    setError(null);
    setAnalyzedRecipe(null);
    setDatabaseRecipes([]);
    // Reset feedback when generating new recipe
    setFeedbackHistory([]);
    setFeedbackText('');
    setShowFeedback(false);

    try {
      if (recipeSource === 'ai') {
        const response = await fetch(`${API_URL}/recipes/generate-from-ingredients`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ingredients: confirmedIngredients.map(i => i.name)
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to generate recipe');
        }

        const recipe = await response.json();
        setAnalyzedRecipe(recipe);
        setShowConfirmation(false);
        setCurrentStep(4);
        toast.success('Recipe generated successfully!');

      } else {
        const ingredientsStr = confirmedIngredients.map(i => i.name).join(',');
        const response = await fetch(`${API_URL}/spoonacular/generate_recipes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ingredients: ingredientsStr,
            filters: []
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to fetch recipes');
        }

        const data = await response.json();
        
        if (!data.recipes || data.recipes.length === 0) {
          throw new Error('No recipes found with these ingredients');
        }

        setDatabaseRecipes(data.recipes);
        setShowConfirmation(false);
        setCurrentStep(4);
        toast.success(`Found ${data.recipes.length} recipes!`);
      }

    } catch (err) {
      console.error('Error generating recipe:', err);
      toast.error(err.message || 'Failed to generate recipe. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // NEW: Handle recipe refinement (similar to AIRecipeGenerator)
  const handleRefineRecipe = async () => {
    if (!feedbackText.trim()) return;

    setIsRefining(true);
    
    try {
      const requestData = {
        original_recipe: analyzedRecipe,
        feedback: feedbackText,
        feedback_history: feedbackHistory.map(item => item.feedback)
      };

      const response = await axios.post(`${API_URL}/recipes/refine-ai`, requestData, {
        timeout: 60000
      });

      setAnalyzedRecipe(response.data);
      
      // Add to feedback history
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

  // NEW: Handle quick feedback selection
  const handleQuickFeedback = (text) => {
    setFeedbackText(text);
    setShowFeedback(true);
  };

  const fetchRecipeDetails = async (recipeId) => {
    setLoadingRecipeDetails(true);
    try {
      const response = await fetch(`${API_URL}/spoonacular/recipe_details/${recipeId}`);
      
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
      setLoadingRecipeDetails(false);
    }
  };

  const handleRecipeClick = async (recipe) => {
    setShowRecipeModal(true);
    setSelectedDbRecipe(recipe);
    
    const details = await fetchRecipeDetails(recipe.id);
    if (details) {
      setSelectedDbRecipe(details);
    }
  };

  const closeModal = () => {
    setShowRecipeModal(false);
    setSelectedDbRecipe(null);
  };

  const stripHtml = (html) => {
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setAnalyzedRecipe(null);
    setDatabaseRecipes([]);
    setDetectedIngredients([]);
    setConfirmedIngredients([]);
    setShowConfirmation(false);
    setError(null);
    setCurrentStep(1);
    // Reset feedback state
    setFeedbackHistory([]);
    setFeedbackText('');
    setShowFeedback(false);
  };

  const progressPercentage = Math.min(((currentStep - 1) / (steps.length - 1)) * 100, 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 bg-amber-600">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
              <Camera size={32} className="text-white" />
            </div>
          </div>
          <h1 className="font-serif text-5xl font-bold text-white mb-4">
            Fridge Analyzer
          </h1>
          <p className="text-xl text-orange-50 max-w-2xl mx-auto">
            Take a photo of your fridge, let AI identify ingredients, and discover delicious recipes!
          </p>
        </div>
      </section>

      {/* Progress Indicator */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20">
          <div className="relative flex items-center justify-between px-4">
            <div className="absolute top-6 left-20 right-20 h-1 bg-gray-200"></div>
            
            <div 
              className="absolute top-6 left-20 h-1 bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-500 ease-out"
              style={{ 
                width: `calc((100% - 10rem) * ${progressPercentage / 100})`,
                maxWidth: `calc(100% - 10rem)` 
              }}
            ></div>

            {steps.map((step) => {
              const StepIcon = step.icon;
              const isCompleted = currentStep > step.number;
              const isCurrent = currentStep === step.number;
              
              return (
                <div key={step.number} className="flex flex-col items-center flex-1 relative z-10">
                  <div className={`
                    w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg
                    transition-all duration-300 bg-white
                    ${isCompleted 
                      ? 'ring-4 ring-green-500 text-green-500' 
                      : isCurrent 
                        ? 'ring-4 ring-orange-500 text-orange-500 animate-pulse' 
                        : 'ring-2 ring-gray-300 text-gray-400'
                    }
                  `}>
                    {isCompleted ? (
                      <Check size={24} className="animate-in zoom-in duration-300" />
                    ) : (
                      <StepIcon size={20} />
                    )}
                  </div>
                  
                  <div className={`
                    mt-3 text-sm font-semibold text-center transition-colors duration-300
                    ${isCompleted || isCurrent ? 'text-gray-900' : 'text-gray-500'}
                  `}>
                    {step.label}
                  </div>
                  
                  {isCurrent && !loading && (
                    <div className="mt-1 w-2 h-2 bg-orange-500 rounded-full"></div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          {/* Left Panel */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-white/20">
            {!imagePreview ? (
              <div>
                <h2 className="font-serif text-3xl font-bold text-gray-900 mb-6">Upload Fridge Photo</h2>
                
                <input
                  type="file"
                  id="fridge-photo"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <label
                  htmlFor="fridge-photo"
                  className="cursor-pointer block"
                >
                  <div className="border-4 border-dashed border-orange-200 rounded-xl p-12 hover:border-orange-400 transition-all hover:bg-orange-50/50">
                    <Upload size={64} className="mx-auto mb-4 text-orange-400" />
                    <h3 className="text-xl font-semibold mb-2 text-gray-700 text-center">
                      Click to upload or drag and drop
                    </h3>
                    <p className="text-gray-500 text-center">
                      PNG, JPG, WEBP up to 10MB
                    </p>
                  </div>
                </label>

                <div className="mt-8 bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-6 border border-orange-100">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <AlertCircle size={20} className="text-orange-600" />
                    Tips for best results:
                  </h4>
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-center gap-2">
                      <Check size={16} className="text-green-600" />
                      Take a clear, well-lit photo
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={16} className="text-green-600" />
                      Include all visible ingredients
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={16} className="text-green-600" />
                      Avoid blurry or dark images
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="font-serif text-2xl font-bold text-gray-900">Your Photo</h2>
                  <button
                    onClick={clearImage}
                    className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all font-medium flex items-center gap-2"
                  >
                    <X size={16} />
                    Remove
                  </button>
                </div>
                
                <img
                  src={imagePreview}
                  alt="Fridge preview"
                  className="w-full rounded-xl shadow-md mb-4"
                />
                
                {!showConfirmation && (
                  <button
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="w-full py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold text-lg hover:from-orange-600 hover:to-amber-600 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transform hover:-translate-y-0.5"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        Analyzing with AI...
                      </>
                    ) : (
                      <>
                        <Camera size={20} />
                        Detect Ingredients
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Panel - WITH CONFIDENCE RESTORED */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-white/20 flex flex-col">
            {loading && showConfirmation && (
              <div className="flex flex-col items-center justify-center flex-1">
                <Loader2 size={48} className="animate-spin text-orange-600 mb-4" />
                <p className="text-gray-600 text-lg mb-6">
                  {recipeSource === 'ai' ? 'Creating your AI recipe...' : 'Finding recipes...'}
                </p>
                
                <div className="w-full">
                  <p className="text-sm font-semibold text-gray-700 mb-3 text-center">Using these ingredients:</p>
                  <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4 border border-orange-100">
                    <div className="flex flex-wrap gap-2 justify-center">
                      {confirmedIngredients.slice(0, 12).map((ing, idx) => (
                        <span key={idx} className="px-3 py-1 bg-white rounded-full text-sm font-medium text-gray-700 border border-orange-200">
                          {ing.name}
                        </span>
                      ))}
                      {confirmedIngredients.length > 12 && (
                        <span className="px-3 py-1 bg-orange-500 text-white rounded-full text-sm font-medium">
                          +{confirmedIngredients.length - 12} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {loading && !showConfirmation && (
              <div className="flex flex-col items-center justify-center flex-1">
                <Loader2 size={48} className="animate-spin text-orange-600 mb-4" />
                <p className="text-gray-600 text-lg">Analyzing your fridge with AI...</p>
              </div>
            )}

            {!loading && showConfirmation && (
              <div className="flex flex-col h-full">
                <div className="mb-4">
                  <h2 className="font-serif text-2xl font-bold text-gray-900 mb-2">Detected Ingredients</h2>
                  <p className="text-gray-600 text-sm">Review confidence levels and edit as needed.</p>
                </div>

                {/* Recipe Source Selection */}
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-4 rounded-xl border border-orange-100 mb-4">
                  <h3 className="font-semibold text-gray-900 mb-3 text-sm">Choose Recipe Source:</h3>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setRecipeSource('ai')}
                      className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all text-sm ${
                        recipeSource === 'ai'
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md'
                          : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                      }`}
                    >
                      <Sparkles size={16} className="inline mr-2" />
                      AI Recipe
                    </button>
                    <button
                      onClick={() => setRecipeSource('database')}
                      className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all text-sm ${
                        recipeSource === 'database'
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md'
                          : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                      }`}
                    >
                      <ChefHat size={16} className="inline mr-2" />
                      Database
                    </button>
                  </div>
                </div>

                {/* Confirmed Ingredients - WITH CONFIDENCE */}
                <div className="mb-4 flex-shrink-0">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2 text-sm">
                    <Check size={16} className="text-green-500" />
                    Ingredients ({confirmedIngredients.length})
                  </h4>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-3 border border-green-200 max-h-56 overflow-y-auto">
                    <div className="space-y-2">
                      {confirmedIngredients.map((ingredient, index) => (
                        <div key={index} className="group relative">
                          {editingIndex === index ? (
                            <div className="flex items-center gap-2 bg-white rounded-lg p-2 border border-green-300">
                              <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSaveEdit(index)}
                                className="flex-1 px-2 py-1 border border-green-300 rounded text-sm"
                                autoFocus
                              />
                              <button onClick={() => handleSaveEdit(index)} className="p-1 hover:bg-green-100 rounded">
                                <Check size={14} className="text-green-600" />
                              </button>
                              <button onClick={handleCancelEdit} className="p-1 hover:bg-gray-100 rounded">
                                <X size={14} className="text-gray-600" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between bg-white rounded-lg p-2 border border-green-200 hover:border-green-300 transition-colors">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <span className="text-sm font-medium text-gray-900 truncate">{ingredient.name}</span>
                                
                                {/* Confidence Badge - RESTORED */}
                                {ingredient.confidence && !ingredient.manual && (
                                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${getConfidenceColor(ingredient.confidence)}`}>
                                    {Math.round(ingredient.confidence * 100)}%
                                  </span>
                                )}
                                
                                {ingredient.manual && (
                                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-semibold border border-blue-200">
                                    Added
                                  </span>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                  onClick={() => handleEditConfirmed(index)} 
                                  className="p-1 hover:bg-green-100 rounded"
                                  title="Edit ingredient"
                                >
                                  <Edit2 size={12} className="text-gray-600" />
                                </button>
                                <button 
                                  onClick={() => handleRemoveConfirmed(index)} 
                                  className="p-1 hover:bg-red-100 rounded"
                                  title="Remove ingredient"
                                >
                                  <Trash2 size={12} className="text-red-600" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Confidence Legend */}
                  <div className="mt-2 flex items-center justify-center gap-4 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-green-200 border border-green-400"></div>
                      <span>High (90%+)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-amber-200 border border-amber-400"></div>
                      <span>Good (70-89%)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-orange-200 border border-orange-400"></div>
                      <span>Low (&lt;70%)</span>
                    </div>
                  </div>
                </div>

                {/* Add New Ingredient */}
                <div className="mb-4 flex-shrink-0">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newIngredient}
                      onChange={(e) => setNewIngredient(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddIngredient()}
                      placeholder="Add ingredient..."
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <button
                      onClick={handleAddIngredient}
                      disabled={!newIngredient.trim()}
                      className="px-3 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                {/* Generate Recipe Button */}
                <button
                  onClick={handleGenerateRecipe}
                  disabled={confirmedIngredients.length === 0 || loading}
                  className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold hover:from-orange-600 hover:to-amber-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg mt-auto"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Generating...
                    </>
                  ) : recipeSource === 'ai' ? (
                    <>
                      <Sparkles size={20} />
                      Generate AI Recipe
                    </>
                  ) : (
                    <>
                      <ChefHat size={20} />
                      Find Database Recipes
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Empty State */}
            {!loading && !showConfirmation && !imagePreview && (
              <div className="flex flex-col items-center justify-center flex-1 text-center">
                <Camera size={80} className="text-gray-300 mb-4" />
                <h3 className="font-serif text-2xl font-semibold text-gray-700 mb-2">
                  Your results will appear here
                </h3>
                <p className="text-gray-500">
                  Upload a photo of your fridge and let AI work its magic!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Recipe Results Section - WITH FEEDBACK SYSTEM */}
        {analyzedRecipe && (
          <div>
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-8 border border-white/20">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full mb-4">
                    <Sparkles size={14} className="text-purple-600" />
                    <span className="text-xs font-semibold text-purple-700">AI Generated</span>
                  </div>
                  <h3 className="font-serif text-4xl font-bold text-gray-900 mb-4">
                    {analyzedRecipe.title}
                  </h3>
                  <div className="flex flex-wrap gap-4 text-gray-600 mb-4">
                    {analyzedRecipe.prep_time && (
                      <span className="flex items-center gap-2 bg-gradient-to-br from-orange-50 to-amber-50 px-4 py-2 rounded-lg">
                        <Clock size={16} />
                        Prep: {analyzedRecipe.prep_time}min
                      </span>
                    )}
                    {analyzedRecipe.cook_time && (
                      <span className="flex items-center gap-2 bg-gradient-to-br from-orange-50 to-amber-50 px-4 py-2 rounded-lg">
                        <ChefHat size={16} />
                        Cook: {analyzedRecipe.cook_time}min
                      </span>
                    )}
                    {analyzedRecipe.servings && (
                      <span className="flex items-center gap-2 bg-gradient-to-br from-orange-50 to-amber-50 px-4 py-2 rounded-lg">
                        <Users size={16} />
                        Serves {analyzedRecipe.servings}
                      </span>
                    )}
                  </div>
                  <FavoriteButton 
                    recipe={{
                      id: analyzedRecipe.id || `ai-${Date.now()}`,
                      title: analyzedRecipe.title,
                      image_url: analyzedRecipe.image_url,
                      source: "fridge_ai"
                    }}
                  />
                </div>
              </div>

              <img
                src={analyzedRecipe.image_url}
                alt={analyzedRecipe.title}
                className="w-full h-96 object-cover rounded-xl shadow-lg mb-6"
              />

              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <h4 className="font-serif text-2xl font-semibold mb-4 text-gray-900">Ingredients</h4>
                  <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-6 border border-orange-100">
                    <ul className="space-y-2">
                      {analyzedRecipe.ingredients.map((ingredient, index) => (
                        <li key={index} className="flex items-start gap-3 text-gray-700 text-lg">
                          <span className="text-orange-500 mt-1 text-xl">•</span>
                          <span>{ingredient}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="font-serif text-2xl font-semibold mb-4 text-gray-900">Instructions</h4>
                  <ol className="space-y-4">
                    {analyzedRecipe.instructions.map((step, index) => (
                      <li key={index} className="flex gap-4">
                        <span className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-500 text-white rounded-full flex items-center justify-center font-semibold shadow-md">
                          {index + 1}
                        </span>
                        <span className="text-gray-700 text-lg pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {analyzedRecipe.nutrition && (
                <div className="mt-6 bg-gradient-to-br from-orange-50 to-amber-50 p-6 rounded-xl border border-orange-100">
                  <h4 className="font-serif text-xl font-semibold mb-4 text-gray-900">Nutrition Information</h4>
                  <div className="grid grid-cols-4 gap-4 text-center">
                    {Object.entries(analyzedRecipe.nutrition).map(([key, value]) => (
                      <div key={key}>
                        <div className="text-2xl font-bold text-orange-600">{value}</div>
                        <div className="text-xs text-gray-600 capitalize mt-1">{key}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* NEW: Feedback Section - Similar to AIRecipeGenerator */}
              <div className="mt-8 border-t border-gray-200 pt-6">
                <h4 className="font-serif text-xl font-semibold mb-4 text-gray-900 flex items-center gap-2">
                  <MessageSquare size={20} />
                  Refine this recipe
                </h4>
                
                {/* Quick Feedback Buttons */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-4">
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
                      placeholder="Tell AI what to change... e.g., 'Make it spicier', 'Add more vegetables', 'Use less oil', 'Make it kid-friendly'"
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
          </div>
        )}

        {/* Database Recipes - keeping same as before */}
        {databaseRecipes.length > 0 && (
          <div>
            <div className="mb-8">
              <h2 className="font-serif text-4xl font-bold text-gray-900 mb-2">
                Found {databaseRecipes.length} Recipes
              </h2>
              <p className="text-gray-600">Click on a recipe to view full details</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {databaseRecipes.map((recipe) => (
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
                    <h4 className="font-serif text-2xl font-semibold text-gray-900 mb-4 line-clamp-2">
                      {recipe.title}
                    </h4>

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
      </div>

      {/* Modal - keeping same as before */}
      {showRecipeModal && selectedDbRecipe && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-8 flex items-center justify-between z-10 rounded-t-3xl">
              <h2 className="font-serif text-3xl font-bold text-gray-900 pr-8">
                {selectedDbRecipe.title}
              </h2>
              <div className="flex items-center gap-2">
                <FavoriteButton 
                  recipe={{
                    id: selectedDbRecipe.id.toString(),
                    title: selectedDbRecipe.title,
                    image_url: selectedDbRecipe.image,
                    source: "fridge_db"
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

            {loadingRecipeDetails && (
              <div className="p-16 flex flex-col items-center justify-center">
                <Loader2 className="animate-spin text-orange-600 mb-4" size={56} />
                <p className="text-gray-600 text-lg">Loading recipe details...</p>
              </div>
            )}

            {!loadingRecipeDetails && (
              <div className="p-8">
                {selectedDbRecipe.image && (
                  <img
                    src={selectedDbRecipe.image}
                    alt={selectedDbRecipe.title}
                    className="w-full h-80 object-cover rounded-2xl mb-8 shadow-lg"
                  />
                )}

                <div className="flex items-center gap-8 mb-8 pb-8 border-b border-gray-200">
                  {selectedDbRecipe.readyInMinutes > 0 && (
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                        <Clock size={24} className="text-white" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900">{selectedDbRecipe.readyInMinutes}</div>
                        <div className="text-sm text-gray-600">minutes</div>
                      </div>
                    </div>
                  )}
                  {selectedDbRecipe.servings > 0 && (
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                        <Users size={24} className="text-white" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900">{selectedDbRecipe.servings}</div>
                        <div className="text-sm text-gray-600">servings</div>
                      </div>
                    </div>
                  )}
                </div>

                {selectedDbRecipe.summary && (
                  <div className="mb-8">
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">About This Recipe</h3>
                    <p className="text-gray-600 leading-relaxed text-lg">
                      {stripHtml(selectedDbRecipe.summary)}
                    </p>
                  </div>
                )}

                {/* Nutrition Section */}
                {selectedDbRecipe.nutrition && selectedDbRecipe.nutrition.nutrients && (
                  <div className="mb-8">
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Nutrition Information</h3>
                    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-100">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {selectedDbRecipe.nutrition.nutrients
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

                {selectedDbRecipe.extendedIngredients && selectedDbRecipe.extendedIngredients.length > 0 && (
                  <div className="mb-8">
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Ingredients</h3>
                    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-100">
                      <ul className="space-y-3">
                        {selectedDbRecipe.extendedIngredients.map((ing, idx) => (
                          <li key={idx} className="flex items-center gap-3 text-gray-700 text-lg">
                            <span className="w-2 h-2 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex-shrink-0"></span>
                            <span>{ing.original || `${ing.amount} ${ing.unit} ${ing.name}`}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {selectedDbRecipe.instructions && (
                  <div>
                    <h3 className="font-serif text-2xl font-semibold text-gray-900 mb-4">Instructions</h3>
                    <div className="prose prose-orange prose-lg max-w-none">
                      <div 
                        className="text-gray-600 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: selectedDbRecipe.instructions }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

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

export default FridgeAnalyzer;