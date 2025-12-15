"""
Embedding Service for RAG (Retrieval-Augmented Generation)
Handles vector embeddings for recipes to enable semantic search and retrieval
"""

import os
import logging
from typing import List, Dict, Any, Optional
from pathlib import Path
from dotenv import load_dotenv
import numpy as np
from sentence_transformers import SentenceTransformer  # type: ignore
from motor.motor_asyncio import AsyncIOMotorClient

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Service for creating and searching recipe embeddings"""
    
    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        """
        Initialize the embedding service
        
        Args:
            model_name: Name of the sentence-transformer model to use
                       Default: "all-MiniLM-L6-v2" (384 dimensions, fast and good quality)
                       Alternative: "all-mpnet-base-v2" (768 dimensions, higher quality but slower)
        """
        logger.info("🚀 Initializing Embedding Service for RAG...")
        
        # Load the embedding model
        try:
            logger.info(f"📦 Loading embedding model: {model_name}")
            self.model = SentenceTransformer(model_name)
            self.embedding_dim = self.model.get_sentence_embedding_dimension()
            logger.info(f"✅ Embedding model loaded (dimension: {self.embedding_dim})")
        except Exception as e:
            logger.error(f"❌ Failed to load embedding model: {e}")
            logger.info("💡 Install with: pip install sentence-transformers")
            self.model = None
            self.embedding_dim = None
        
        # MongoDB connection for vector search
        mongo_url = os.environ.get('MONGO_URI', 'mongodb://localhost:27017')
        self.client = AsyncIOMotorClient(mongo_url)
        self.db = self.client[os.environ.get('DB_NAME', 'dishcovery')]
        self.recipes_collection = self.db['recipes']
        
        logger.info("✅ Embedding Service initialized")
    
    def create_recipe_text(self, recipe: Dict[str, Any]) -> str:
        """
        Convert recipe to a text representation for embedding
        
        Args:
            recipe: Recipe dictionary with title, ingredients, instructions
            
        Returns:
            Combined text string representing the recipe
        """
        parts = []
        
        # Add title (most important)
        if 'title' in recipe:
            parts.append(f"Recipe: {recipe['title']}")
        
        # Add ingredients
        if 'ingredients' in recipe and isinstance(recipe['ingredients'], list):
            ingredients_text = ", ".join(recipe['ingredients'][:10])  # Limit to first 10
            parts.append(f"Ingredients: {ingredients_text}")
        
        # Add instructions summary (first 2 steps)
        if 'instructions' in recipe and isinstance(recipe['instructions'], list):
            instructions_text = " ".join(recipe['instructions'][:2])
            if len(instructions_text) > 200:
                instructions_text = instructions_text[:200]
            parts.append(f"Method: {instructions_text}")
        
        # Add detected ingredients if from fridge
        if 'detected_ingredients' in recipe and isinstance(recipe['detected_ingredients'], list):
            detected_text = ", ".join(recipe['detected_ingredients'])
            parts.append(f"From fridge: {detected_text}")
        
        return " | ".join(parts)
    
    def generate_embedding(self, text: str) -> Optional[List[float]]:
        """
        Generate embedding vector for text
        
        Args:
            text: Input text to embed
            
        Returns:
            List of floats representing the embedding vector, or None if model unavailable
        """
        if not self.model:
            logger.warning("⚠️ Embedding model not available")
            return None
        
        try:
            # Generate embedding
            embedding = self.model.encode(text, convert_to_numpy=True)
            return embedding.tolist()
        except Exception as e:
            logger.error(f"❌ Failed to generate embedding: {e}")
            return None
    
    async def add_embedding_to_recipe(self, recipe_id: str) -> bool:
        """
        Generate and add embedding to an existing recipe in the database
        
        Args:
            recipe_id: The recipe ID to add embedding to
            
        Returns:
            True if successful, False otherwise
        """
        try:
            # Get recipe from database
            recipe = await self.recipes_collection.find_one({"id": recipe_id})
            
            if not recipe:
                logger.warning(f"⚠️ Recipe {recipe_id} not found")
                return False
            
            # Create text representation
            recipe_text = self.create_recipe_text(recipe)
            
            # Generate embedding
            embedding = self.generate_embedding(recipe_text)
            
            if not embedding:
                return False
            
            # Update recipe with embedding
            await self.recipes_collection.update_one(
                {"id": recipe_id},
                {"$set": {"embedding": embedding, "embedding_text": recipe_text}}
            )
            
            logger.info(f"✅ Added embedding to recipe: {recipe.get('title', recipe_id)}")
            return True
            
        except Exception as e:
            logger.error(f"❌ Failed to add embedding to recipe {recipe_id}: {e}")
            return False
    
    async def embed_all_recipes(self, force: bool = False) -> Dict[str, int]:
        """
        Generate embeddings for all recipes in the database
        
        Args:
            force: If True, regenerate embeddings even if they exist
            
        Returns:
            Dictionary with counts of processed, skipped, and failed recipes
        """
        logger.info("🔄 Starting batch embedding generation...")
        
        stats = {
            "processed": 0,
            "skipped": 0,
            "failed": 0
        }
        
        try:
            # Query recipes that need embeddings
            query = {} if force else {"embedding": {"$exists": False}}
            recipes = await self.recipes_collection.find(query).to_list(length=None)
            
            total = len(recipes)
            logger.info(f"📊 Found {total} recipes to process")
            
            for idx, recipe in enumerate(recipes, 1):
                recipe_id = recipe.get('id')
                
                if not recipe_id:
                    stats["failed"] += 1
                    continue
                
                # Skip if embedding exists and not forcing
                if not force and 'embedding' in recipe:
                    stats["skipped"] += 1
                    continue
                
                # Generate embedding
                success = await self.add_embedding_to_recipe(recipe_id)
                
                if success:
                    stats["processed"] += 1
                else:
                    stats["failed"] += 1
                
                # Log progress every 10 recipes
                if idx % 10 == 0:
                    logger.info(f"   Progress: {idx}/{total} recipes processed")
            
            logger.info(f"✅ Batch embedding complete!")
            logger.info(f"   Processed: {stats['processed']}")
            logger.info(f"   Skipped: {stats['skipped']}")
            logger.info(f"   Failed: {stats['failed']}")
            
            return stats
            
        except Exception as e:
            logger.error(f"❌ Batch embedding failed: {e}")
            return stats
    
    async def search_similar_recipes(
        self, 
        query_text: str, 
        limit: int = 5,
        min_score: float = 0.3
    ) -> List[Dict[str, Any]]:
        """
        Search for recipes similar to the query text using semantic search
        
        Args:
            query_text: Text to search for (e.g., "chicken pasta tomato")
            limit: Maximum number of results to return
            min_score: Minimum similarity score (0-1) to include results
            
        Returns:
            List of recipe dictionaries with similarity scores
        """
        if not self.model:
            logger.warning("⚠️ Embedding model not available, returning empty results")
            return []
        
        try:
            # Generate embedding for query
            query_embedding = self.generate_embedding(query_text)
            
            if not query_embedding:
                return []
            
            # Get all recipes with embeddings
            recipes_with_embeddings = await self.recipes_collection.find(
                {"embedding": {"$exists": True}}
            ).to_list(length=None)
            
            if not recipes_with_embeddings:
                logger.warning("⚠️ No recipes with embeddings found in database")
                return []
            
            # Calculate cosine similarity for each recipe
            similarities = []
            
            for recipe in recipes_with_embeddings:
                recipe_embedding = recipe.get('embedding')
                
                if not recipe_embedding:
                    continue
                
                # Calculate cosine similarity
                similarity = self._cosine_similarity(query_embedding, recipe_embedding)
                
                if similarity >= min_score:
                    similarities.append({
                        "recipe": recipe,
                        "similarity_score": float(similarity)
                    })
            
            # Sort by similarity (highest first)
            similarities.sort(key=lambda x: x['similarity_score'], reverse=True)
            
            # Return top results
            results = similarities[:limit]
            
            logger.info(f"🔍 Found {len(results)} similar recipes (out of {len(recipes_with_embeddings)} total)")
            for idx, result in enumerate(results, 1):
                logger.info(f"   {idx}. {result['recipe'].get('title', 'Unknown')} (score: {result['similarity_score']:.3f})")
            
            return results
            
        except Exception as e:
            logger.error(f"❌ Search failed: {e}")
            return []
    
    def _cosine_similarity(self, vec1: List[float], vec2: List[float]) -> float:
        """
        Calculate cosine similarity between two vectors
        
        Args:
            vec1: First vector
            vec2: Second vector
            
        Returns:
            Similarity score between 0 and 1
        """
        try:
            vec1_np = np.array(vec1)
            vec2_np = np.array(vec2)
            
            # Calculate cosine similarity
            dot_product = np.dot(vec1_np, vec2_np)
            norm1 = np.linalg.norm(vec1_np)
            norm2 = np.linalg.norm(vec2_np)
            
            if norm1 == 0 or norm2 == 0:
                return 0.0
            
            similarity = dot_product / (norm1 * norm2)
            
            # Ensure result is between 0 and 1
            return max(0.0, min(1.0, float(similarity)))
            
        except Exception as e:
            logger.error(f"❌ Cosine similarity calculation failed: {e}")
            return 0.0
    
    async def search_by_ingredients(
        self,
        ingredients: List[str],
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Search for recipes by ingredient list
        
        Args:
            ingredients: List of ingredient names
            limit: Maximum number of results
            
        Returns:
            List of similar recipes
        """
        # Create query text from ingredients
        query_text = f"Recipe with ingredients: {', '.join(ingredients)}"
        return await self.search_similar_recipes(query_text, limit=limit)
    
    async def test_connection(self) -> Dict[str, Any]:
        """
        Test the embedding service
        
        Returns:
            Dictionary with service status
        """
        status = {
            "model_loaded": self.model is not None,
            "model_name": self.model.__class__.__name__ if self.model else None,
            "embedding_dimension": self.embedding_dim,
            "database_connected": False,
            "recipes_with_embeddings": 0
        }
        
        try:
            # Test database connection
            count = await self.recipes_collection.count_documents({"embedding": {"$exists": True}})
            status["database_connected"] = True
            status["recipes_with_embeddings"] = count
        except Exception as e:
            logger.error(f"❌ Database connection test failed: {e}")
        
        return status


# Global instance
embedding_service = EmbeddingService()