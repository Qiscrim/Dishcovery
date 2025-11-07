import React, { useState } from 'react';
import Navigation from './components/Navigation';
import HomePage from './pages/HomePage';
import GeneratorPage from './pages/GeneratorPage';
import RecipeDetailPage from './pages/RecipeDetailPage';

export default function DishCovery() {
  const [currentPage, setCurrentPage] = useState('home');
  const [ingredients, setIngredients] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [recipeDetails, setRecipeDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const generateRecipes = async () => {
    if (!ingredients.trim()) {
      alert('Please enter some ingredients first!');
      return;
    }

    setIsLoading(true);
    setRecipes([]);
    setCurrentPage('generator');

    try {
      const response = await fetch('http://localhost:8000/generate_recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ingredients, filters: [] })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Failed to fetch recipes');
      }

      const data = await response.json();

      const transformed = data.recipes.map((r) => ({
        id: r.id,
        name: r.title,
        icon: '',
        image: r.image || '',
        time: r.readyInMinutes + ' mins',
        difficulty: 'Medium',
        description: r.summary ? r.summary.replace(/<\/?[^>]+(>|$)/g, "") : 'No description available',
        cuisine: r.cuisines?.[0] || 'Various'
      }));

      setRecipes(transformed);
    } catch (error) {
      console.error(error);
      alert(error.message || 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRecipeDetails = async (recipeId) => {
    setLoadingDetails(true);
    setCurrentPage('detail');
    
    try {
      const response = await fetch(`http://localhost:8000/recipes/${recipeId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch recipe details');
      }
      
      const data = await response.json();
      setRecipeDetails(data);
    } catch (error) {
      console.error(error);
      alert(error.message || 'Could not load recipe details');
      setCurrentPage('generator');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleRecipeClick = (recipe) => {
    setSelectedRecipe(recipe);
    fetchRecipeDetails(recipe.id);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'white' }}>
      <Navigation currentPage={currentPage} setCurrentPage={setCurrentPage} />
      {currentPage === 'home' ? (
        <HomePage setCurrentPage={setCurrentPage} />
      ) : currentPage === 'detail' ? (
        <RecipeDetailPage 
          recipe={selectedRecipe}
          details={recipeDetails}
          loading={loadingDetails}
          onBack={() => setCurrentPage('generator')}
        />
      ) : (
        <GeneratorPage 
          ingredients={ingredients}
          setIngredients={setIngredients}
          recipes={recipes}
          isLoading={isLoading}
          generateRecipes={generateRecipes}
          onRecipeClick={handleRecipeClick}
        />
      )}
    </div>
  );
}