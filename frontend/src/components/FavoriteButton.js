import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

/**
 * FavoriteButton - Reusable component to add/remove favorites
 * 
 * Usage:
 * <FavoriteButton 
 *   recipe={{ 
 *     id: "123", 
 *     title: "Pasta", 
 *     image_url: "...", 
 *     source: "ai" 
 *   }} 
 * />
 */
const FavoriteButton = ({ recipe }) => {
  const navigate = useNavigate();
  const { isAuthenticated, token } = useAuth();
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(false);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

  useEffect(() => {
    if (isAuthenticated) {
      checkIfFavorite();
    }
  }, [recipe.id, isAuthenticated]);

  const checkIfFavorite = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/favorites`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const favorites = await response.json();
        const exists = favorites.some(fav => fav.recipe_id === recipe.id);
        setIsFavorite(exists);
      }
    } catch (error) {
      console.log('Error checking favorites:', error);
    }
  };

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to save favorites', {
        action: {
          label: 'Login',
          onClick: () => navigate('/login')
        },
        duration: 5000,
      });
      return;
    }

    setLoading(true);

    try {
      if (isFavorite) {
        const response = await fetch(`${API_URL}/auth/favorites/${recipe.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          setIsFavorite(false);
          toast.success('Removed from favorites');
        } else {
          throw new Error('Failed to remove');
        }
      } else {
        const response = await fetch(`${API_URL}/auth/favorites`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            recipe_id: recipe.id,
            title: recipe.title,
            image_url: recipe.image_url || null,
            source: recipe.source
          }),
        });

        if (response.ok) {
          setIsFavorite(true);
          toast.success('Added to favorites!');
        } else {
          const data = await response.json();
          throw new Error(data.detail || 'Failed to add');
        }
      }
    } catch (error) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggleFavorite}
      disabled={loading}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all disabled:opacity-50 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 ${
        isFavorite
          ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white'
          : 'bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:from-orange-600 hover:to-amber-600'
      }`}
      title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
    >
      <Heart
        size={20}
        className={isFavorite ? 'fill-current' : ''}
      />
      {isFavorite ? 'Saved' : 'Save'}
    </button>
  );
};

export default FavoriteButton;