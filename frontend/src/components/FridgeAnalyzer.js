import React, { useState } from 'react';
import { Camera, Upload, Sparkles, X, Clock, Users, ChefHat, AlertCircle } from 'lucide-react';

const FridgeAnalyzer = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzedRecipe, setAnalyzedRecipe] = useState(null);
  const [detectedIngredients, setDetectedIngredients] = useState([]);
  const [error, setError] = useState(null);

  // Backend API URL - Update this to match your server
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select an image file');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setError('Image size should be less than 10MB');
        return;
      }

      setSelectedImage(file);
      setError(null);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) {
      setError('Please select an image first');
      return;
    }

    setLoading(true);
    setAnalyzedRecipe(null);
    setDetectedIngredients([]);
    setError(null);

    try {
      // Create FormData to send image
      const formData = new FormData();
      formData.append('file', selectedImage);

      // Call your backend API
      const response = await fetch(`${API_URL}/recipes/analyze-fridge`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to analyze image');
      }

      const recipe = await response.json();

      // Extract detected ingredients if available
      if (recipe.detected_ingredients) {
        setDetectedIngredients(recipe.detected_ingredients);
      }

      setAnalyzedRecipe(recipe);
      console.log('✅ Recipe generated:', recipe);

    } catch (err) {
      console.error('❌ Error analyzing fridge:', err);
      setError(err.message || 'Failed to analyze image. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setAnalyzedRecipe(null);
    setDetectedIngredients([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex justify-center mb-4">
            <Camera size={48} className="text-green-200" />
          </div>
          <h1 className="text-5xl font-bold mb-4">Fridge Analyzer</h1>
          <p className="text-xl text-green-100 max-w-2xl mx-auto">
            Take a photo of your fridge or ingredients, and our AI will identify what you have and generate a delicious recipe for you!
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center gap-2">
            <AlertCircle size={20} />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-auto">
              <X size={20} />
            </button>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Upload or Preview */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            {!imagePreview ? (
              <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Upload Fridge Photo</h2>
                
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
                  <div className="border-4 border-dashed border-gray-300 rounded-xl p-12 hover:border-green-500 transition-colors">
                    <Upload size={64} className="mx-auto mb-4 text-gray-400" />
                    <h3 className="text-xl font-semibold mb-2 text-gray-700">
                      Click to upload
                    </h3>
                    <p className="text-gray-500 mb-4">
                      or drag and drop
                    </p>
                    <p className="text-sm text-gray-400">
                      Supports: JPG, PNG, WEBP (Max 10MB)
                    </p>
                  </div>
                </label>

                <div className="mt-8 text-left bg-green-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-lg mb-3 text-gray-800">Tips for best results:</h4>
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 font-bold">✓</span>
                      <span>Take a clear, well-lit photo of your fridge or ingredients</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 font-bold">✓</span>
                      <span>Make sure ingredients are visible and not hidden</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 font-bold">✓</span>
                      <span>You can take a photo of your entire fridge or specific items</span>
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Your Photo</h2>
                  <button
                    onClick={clearImage}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    title="Remove photo"
                  >
                    <X size={24} className="text-gray-600" />
                  </button>
                </div>

                <div className="mb-6">
                  <img
                    src={imagePreview}
                    alt="Fridge preview"
                    className="w-full h-80 object-cover rounded-lg shadow-md"
                  />
                </div>

                {detectedIngredients.length > 0 && (
                  <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
                    <h4 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                      <Sparkles size={20} />
                      Detected Ingredients:
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {detectedIngredients.map((ingredient, index) => (
                        <span
                          key={index}
                          className="px-3 py-1.5 bg-white text-green-700 rounded-full text-sm font-medium shadow-sm border border-green-200"
                        >
                          {ingredient}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={handleAnalyze}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-4 rounded-lg font-semibold text-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Analyzing your fridge...
                    </>
                  ) : (
                    <>
                      <Sparkles size={24} />
                      Analyze & Generate Recipe
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Panel - Analysis Result */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            {loading && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <h3 className="text-2xl font-semibold mb-2 text-gray-800">
                  Analyzing Your Fridge...
                </h3>
                <p className="text-gray-600">
                  Our AI is identifying ingredients and creating a perfect recipe for you!
                </p>
                <div className="mt-6 flex justify-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-3 h-3 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-3 h-3 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            )}

            {!loading && !analyzedRecipe && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Camera size={80} className="text-gray-300 mb-4" />
                <h3 className="text-2xl font-semibold text-gray-700 mb-2">
                  Your recipe will appear here
                </h3>
                <p className="text-gray-500">
                  Upload a photo of your fridge and let AI work its magic!
                </p>
              </div>
            )}

            {!loading && analyzedRecipe && (
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-3xl font-bold text-gray-900 mb-2">
                      {analyzedRecipe.title}
                    </h3>
                    <div className="flex gap-4 text-gray-600 text-sm">
                      <span className="flex items-center gap-1">
                        <Clock size={16} />
                        Prep: {analyzedRecipe.prep_time}min
                      </span>
                      <span className="flex items-center gap-1">
                        <ChefHat size={16} />
                        Cook: {analyzedRecipe.cook_time}min
                      </span>
                      <span className="flex items-center gap-1">
                        <Users size={16} />
                        Serves {analyzedRecipe.servings}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={clearImage}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 font-medium transition-colors text-sm"
                  >
                    Try Another
                  </button>
                </div>

                <img
                  src={analyzedRecipe.image_url}
                  alt={analyzedRecipe.title}
                  className="w-full h-48 object-cover rounded-lg shadow-md"
                />

                <div>
                  <h4 className="text-lg font-semibold mb-3 text-gray-900">Ingredients:</h4>
                  <ul className="space-y-2">
                    {analyzedRecipe.ingredients.map((ingredient, index) => (
                      <li key={index} className="flex items-start gap-2 text-gray-700">
                        <span className="text-green-500 mt-1">•</span>
                        <span>{ingredient}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-lg font-semibold mb-3 text-gray-900">Instructions:</h4>
                  <ol className="space-y-3">
                    {analyzedRecipe.instructions.map((step, index) => (
                      <li key={index} className="flex gap-3 text-gray-700">
                        <span className="flex-shrink-0 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </span>
                        <span className="pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {analyzedRecipe.nutrition && (
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <h4 className="font-semibold mb-3 text-gray-900">Nutrition Information:</h4>
                    <div className="grid grid-cols-4 gap-3 text-center">
                      {Object.entries(analyzedRecipe.nutrition).map(([key, value]) => (
                        <div key={key}>
                          <div className="text-xl font-bold text-green-600">{value}</div>
                          <div className="text-xs text-gray-600 capitalize">{key}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FridgeAnalyzer;