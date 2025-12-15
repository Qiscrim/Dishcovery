"""
Recipe Generator Service with RAG (Retrieval-Augmented Generation)
Handles AI-powered recipe generation from ingredient lists with context retrieval
"""

import os
import json
import logging
import urllib.parse
from typing import List, Optional, Dict, Any
from pathlib import Path
from dotenv import load_dotenv
import requests

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)


class RecipeGeneratorService:
    """Service for generating recipes from ingredient lists using Groq LLM with RAG"""
    
    def __init__(self, embedding_service=None):
        """Initialize Recipe Generator with Groq API and RAG capability"""
        self.groq_api_key = os.environ.get('GROQ_API_KEY', '')
        self.embedding_service = embedding_service  # NEW: RAG capability
        
        if self.groq_api_key:
            logger.info("✅ Recipe Generator - Groq API initialized")
        else:
            logger.warning("⚠️ Recipe Generator - No Groq API key found")
            logger.info("💡 Add GROQ_API_KEY to .env file")
        
        # NEW: Log RAG status
        if self.embedding_service:
            logger.info("🔍 RAG enabled - Will retrieve similar recipes for context")
        else:
            logger.info("ℹ️ RAG disabled - Generating without retrieval")
    
    def _generate_food_image_url(self, recipe_title: str) -> str:
        """Generate a food image URL using Pollinations.ai"""
        try:
            prompt = f"professional food photography of {recipe_title}, appetizing, high quality, restaurant style, culinary, delicious"
            encoded_prompt = urllib.parse.quote(prompt)
            image_url = f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=800&height=400&nologo=true"
            logger.info(f"🖼️ Generated image URL for: {recipe_title}")
            return image_url
        except Exception as e:
            logger.error(f"❌ Failed to generate image URL: {str(e)}")
            return "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&h=400&fit=crop"
    
    async def _retrieve_similar_recipes(self, ingredients: List[str], limit: int = 3) -> str:
        """
        NEW: Retrieve similar recipes for RAG context
        
        Args:
            ingredients: List of ingredients to search for
            limit: Number of similar recipes to retrieve
            
        Returns:
            Formatted string of similar recipes for LLM context
        """
        if not self.embedding_service:
            return ""
        
        try:
            logger.info(f"🔍 Retrieving {limit} similar recipes for RAG context...")
            
            # Search for similar recipes
            similar_recipes = await self.embedding_service.search_by_ingredients(
                ingredients=ingredients,
                limit=limit
            )
            
            if not similar_recipes:
                logger.info("   No similar recipes found")
                return ""
            
            # Format similar recipes for LLM context
            context_parts = ["Here are some similar recipes for inspiration:"]
            
            for idx, result in enumerate(similar_recipes, 1):
                recipe = result['recipe']
                score = result['similarity_score']
                
                context_parts.append(f"\n{idx}. {recipe.get('title', 'Unknown Recipe')} (relevance: {score:.2f})")
                
                # Add ingredients
                if 'ingredients' in recipe:
                    ingredients_list = recipe['ingredients'][:5]  # First 5 ingredients
                    context_parts.append(f"   Ingredients: {', '.join(ingredients_list)}")
                
                # Add brief method
                if 'instructions' in recipe and len(recipe['instructions']) > 0:
                    first_step = recipe['instructions'][0][:100]  # First 100 chars
                    context_parts.append(f"   Method: {first_step}...")
            
            context = "\n".join(context_parts)
            logger.info(f"✅ Retrieved {len(similar_recipes)} recipes for context")
            
            return context
            
        except Exception as e:
            logger.error(f"❌ Failed to retrieve similar recipes: {e}")
            return ""
    
    async def generate_recipe(
        self, 
        ingredients: Optional[List[str]] = None,
        dietary_restrictions: Optional[List[str]] = None,
        cuisine_type: Optional[str] = None,
        meal_type: Optional[str] = None,
        servings: int = 4,
        prep_time_max: Optional[int] = None,
        user_id: str = "anonymous"
    ) -> Dict[str, Any]:
        """
        Generate a creative recipe using Groq AI with RAG
        """
        try:
            logger.info(f"🍳 Generating recipe for user: {user_id}")
            if ingredients:
                logger.info(f"   Ingredients: {', '.join(ingredients)}")
            
            # NEW: Retrieve similar recipes for context (RAG)
            rag_context = ""
            if ingredients and self.embedding_service:
                rag_context = await self._retrieve_similar_recipes(ingredients, limit=3)
            
            # Build creative prompt with RAG context
            prompt_parts = []
            
            # Add RAG context if available
            if rag_context:
                prompt_parts.append(rag_context)
                prompt_parts.append("\n---\n")
                prompt_parts.append("Using the above recipes as inspiration (but DON'T copy them directly), create a NEW and CREATIVE recipe.\n")
            
            prompt_parts.extend([
                "You are an innovative chef creating EXCITING and CREATIVE recipes for young adults who want delicious, interesting meals.",
                "",
                "🎯 REQUIREMENTS:"
            ])
            
            if ingredients:
                prompt_parts.append(f"- Main ingredients to use: {', '.join(ingredients)}")
            
            if dietary_restrictions:
                prompt_parts.append(f"- Dietary restrictions: {', '.join(dietary_restrictions)}")
            
            # Only add cuisine type if explicitly specified
            if cuisine_type and cuisine_type.lower() not in ['any cuisine', 'any', '']:
                prompt_parts.append(f"- Cuisine style: {cuisine_type}")
            else:
                prompt_parts.append("- Cuisine style: Create a recipe from ANY world cuisine (NOT limited to Korean). Consider Italian, Mexican, American, Mediterranean, Thai, Japanese, Indian, French, or fusion styles.")
            
            if meal_type:
                prompt_parts.append(f"- Meal type: {meal_type}")
            
            prompt_parts.append(f"- Servings: {servings}")
            
            if prep_time_max:
                prompt_parts.append(f"- Maximum preparation time: {prep_time_max} minutes")
            
            prompt_parts.append("""

✨ BE CREATIVE! Think beyond basic baked/grilled dishes. Consider:
- Diverse international cuisines
- Different cooking methods (stir-fry, pan-seared, stuffed, rolled, wrapped, roasted, grilled)
- Interesting flavor combinations (sweet & spicy, tangy & savory)
- Restaurant-quality techniques that are still easy

Please respond with ONLY a JSON object in this exact format (no markdown, no code blocks):
{
  "title": "Creative Recipe Name That Sounds Delicious",
  "ingredients": ["2 cups flour", "1 lb chicken breast", "1 tbsp olive oil"],
  "instructions": ["Step 1: Prepare ingredients", "Step 2: Cook with technique"],
  "prep_time": 15,
  "cook_time": 30,
  "servings": 4,
  "nutrition": {
    "calories": "350",
    "protein": "25g",
    "carbs": "40g",
    "fat": "12g"
  }
}""")
            
            prompt = "\n".join(prompt_parts)
            
            if not self.groq_api_key:
                logger.warning("⚠️ No Groq API key, using fallback recipe")
                return self._create_fallback_recipe(ingredients, servings)
            
            # Call Groq API
            payload = {
                "model": "llama-3.3-70b-versatile",
                "messages": [
                    {
                        "role": "system",
                        "content": "You are a world-class professional chef who creates innovative, exciting recipes. Generate creative, practical recipes. Always respond with valid JSON only, no markdown formatting."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                "max_tokens": 1000,
                "temperature": 0.8
            }
            
            headers = {
                "Authorization": f"Bearer {self.groq_api_key}",
                "Content-Type": "application/json"
            }
            
            logger.info("🤖 Calling Groq API with RAG context...")
            response = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=30
            )
            
            if response.status_code != 200:
                logger.error(f"❌ Groq API Error: {response.status_code}")
                return self._create_fallback_recipe(ingredients, servings)
            
            # Parse response
            api_data = response.json()
            ai_response = api_data["choices"][0]["message"]["content"].strip()
            
            # Clean markdown formatting
            response_text = ai_response
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            
            recipe_data = json.loads(response_text.strip())
            
            # Generate AI image
            recipe_data["image_url"] = self._generate_food_image_url(recipe_data.get("title", "delicious food"))
            
            logger.info(f"✅ Recipe generated with RAG: {recipe_data.get('title')}")
            return recipe_data
            
        except json.JSONDecodeError as e:
            logger.error(f"❌ Failed to parse recipe JSON: {str(e)}")
            return self._create_fallback_recipe(ingredients, servings)
            
        except Exception as e:
            logger.error(f"❌ Recipe generation failed: {str(e)}")
            import traceback
            logger.error(f"   Traceback: {traceback.format_exc()}")
            return self._create_fallback_recipe(ingredients, servings)
    
    async def refine_recipe(
        self,
        original_recipe: Dict[str, Any],
        feedback: str,
        feedback_history: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """Refine an existing recipe based on user feedback"""
        try:
            logger.info(f"🔄 Refining recipe: {original_recipe.get('title')}")
            
            prompt_parts = [
                "You are a professional chef helping refine a recipe based on user feedback.",
                "",
                "ORIGINAL RECIPE:",
                f"Title: {original_recipe.get('title')}",
                f"Ingredients: {', '.join(original_recipe.get('ingredients', []))}",
                "",
                "USER FEEDBACK:",
                f"'{feedback}'",
            ]
            
            if feedback_history:
                prompt_parts.append("\nPREVIOUS REFINEMENTS:")
                for i, prev in enumerate(feedback_history, 1):
                    prompt_parts.append(f"{i}. {prev}")
            
            prompt_parts.append("""

Create an IMPROVED version that addresses the feedback. Return ONLY valid JSON:
{
  "title": "Improved Recipe Name",
  "ingredients": ["ingredient 1", "ingredient 2"],
  "instructions": ["step 1", "step 2"],
  "prep_time": 15,
  "cook_time": 30,
  "servings": 4,
  "nutrition": {"calories": "350", "protein": "25g", "carbs": "40g", "fat": "12g"}
}""")
            
            prompt = "\n".join(prompt_parts)
            
            payload = {
                "model": "llama-3.3-70b-versatile",
                "messages": [
                    {"role": "system", "content": "You are a helpful chef assistant. Always return valid JSON only."},
                    {"role": "user", "content": prompt}
                ],
                "max_tokens": 1000,
                "temperature": 0.7
            }
            
            headers = {
                "Authorization": f"Bearer {self.groq_api_key}",
                "Content-Type": "application/json"
            }
            
            response = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=30
            )
            
            if response.status_code != 200:
                raise Exception(f"API Error: {response.status_code}")
            
            api_data = response.json()
            ai_response = api_data["choices"][0]["message"]["content"].strip()
            
            # Clean markdown
            if ai_response.startswith("```json"):
                ai_response = ai_response[7:]
            if ai_response.startswith("```"):
                ai_response = ai_response[3:]
            if ai_response.endswith("```"):
                ai_response = ai_response[:-3]
            
            recipe_data = json.loads(ai_response.strip())
            recipe_data["image_url"] = self._generate_food_image_url(recipe_data.get("title", "delicious food"))
            
            logger.info(f"✅ Recipe refined: {recipe_data.get('title')}")
            return recipe_data
            
        except Exception as e:
            logger.error(f"❌ Refinement failed: {str(e)}")
            raise

    def _create_fallback_recipe(self, ingredients: Optional[List[str]] = None, servings: int = 4) -> Dict[str, Any]:
        """Create a simple fallback recipe when API fails"""
        base_ingredients = ingredients[:3] if ingredients else ["eggs", "vegetables", "cheese"]
        fallback_title = f"Simple {base_ingredients[0].title()} Recipe"
        
        return {
            "title": fallback_title,
            "ingredients": base_ingredients + ["olive oil", "salt", "pepper", "garlic"],
            "instructions": [
                f"Prepare and clean {base_ingredients[0]}",
                "Heat olive oil in a large pan over medium heat",
                "Add garlic and cook until fragrant (1 minute)",
                f"Add {base_ingredients[0]} and cook thoroughly",
                "Season with salt and pepper to taste",
                "Serve hot and enjoy!"
            ],
            "prep_time": 10,
            "cook_time": 20,
            "servings": servings,
            "nutrition": {"calories": "300", "protein": "20g", "carbs": "25g", "fat": "10g"},
            "image_url": self._generate_food_image_url(fallback_title)
        }
    
    async def test_connection(self) -> Dict[str, Any]:
        """Test Groq API connection"""
        if not self.groq_api_key:
            return {"status": "not_configured", "message": "No Groq API key"}
        
        try:
            response = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.groq_api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "llama-3.3-70b-versatile",
                    "messages": [{"role": "user", "content": "Say 'Connected!'"}],
                    "max_tokens": 10
                },
                timeout=10
            )
            
            if response.status_code == 200:
                return {
                    "status": "success",
                    "message": "Recipe Generator - Groq API connected",
                    "model": "llama-3.3-70b-versatile",
                    "rag_enabled": self.embedding_service is not None
                }
            else:
                return {"status": "error", "message": f"API returned {response.status_code}"}
                
        except Exception as e:
            return {"status": "error", "message": f"Connection failed: {str(e)}"}