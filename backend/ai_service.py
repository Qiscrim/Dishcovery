import os
import json
import logging
from typing import List, Optional, Dict, Any
from pathlib import Path
from dotenv import load_dotenv
import requests
from PIL import Image

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

class DishCoveryAI:
    def __init__(self):
        """Initialize AI services with Roboflow workflow"""
        # Groq for recipe generation
        self.groq_api_key = os.environ.get('GROQ_API_KEY', '')
        
        # Roboflow workflow configuration
        self.roboflow_api_key = os.environ.get('ROBOFLOW_API_KEY', '')
        self.roboflow_api_url = os.environ.get('ROBOFLOW_API_URL', 'http://localhost:9001')
        self.workspace_name = os.environ.get('ROBOFLOW_WORKSPACE', 'dishcovery-psy06')
        self.workflow_id = os.environ.get('ROBOFLOW_WORKFLOW_ID', 'custom-workflow-2')
        
        # Initialize Roboflow workflow
        if self.roboflow_api_key:
            logger.info("🤖 Initializing Roboflow Custom Workflow...")
            self._init_roboflow_client()
        else:
            logger.warning("⚠️ No Roboflow API key found")
            logger.info("💡 Add ROBOFLOW_API_KEY to .env file")
            self.roboflow_client = None
        
        # Initialize Groq
        if self.groq_api_key:
            logger.info("✅ Groq API initialized for recipe generation")
    
    def _init_roboflow_client(self):
        """Initialize Roboflow workflow client"""
        try:
            from inference_sdk import InferenceHTTPClient
            
            logger.info(f"📦 Connecting to Roboflow workflow...")
            logger.info(f"   Workspace: {self.workspace_name}")
            logger.info(f"   Workflow ID: {self.workflow_id}")
            logger.info(f"   API URL: {self.roboflow_api_url}")
            
            # Initialize client - matches your Roboflow code!
            self.roboflow_client = InferenceHTTPClient(
                api_url=self.roboflow_api_url,
                api_key=self.roboflow_api_key
            )
            
            logger.info("✅ Roboflow workflow client initialized")
            self.vision_ready = True
            
        except ImportError as e:
            logger.error(f"❌ 'inference_sdk' not installed: {e}")
            logger.info("📝 Install with: pip install inference-sdk")
            self.roboflow_client = None
            self.vision_ready = False
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize Roboflow: {e}")
            self.roboflow_client = None
            self.vision_ready = False
    
    async def analyze_fridge_photo(self, image_path: str, user_id: str = "anonymous") -> Dict[str, Any]:
        """
        Analyze fridge photo using Roboflow Custom Workflow
        """
        try:
            if not self.roboflow_client or not self.vision_ready:
                raise ValueError("Roboflow workflow not available. Install: pip install inference-sdk")
            
            logger.info("=" * 60)
            logger.info("🔍 ROBOFLOW WORKFLOW - Fridge Analysis")
            logger.info("=" * 60)
            logger.info(f"📁 Image: {image_path}")
            
            # Validate image
            if not os.path.exists(image_path):
                raise FileNotFoundError(f"Image not found: {image_path}")
            
            # Load image and convert to compatible format if needed
            img = Image.open(image_path)
            logger.info(f"🖼️  Size: {img.size}, Format: {img.format}")
            
            # Convert AVIF and other formats to JPEG for compatibility
            converted_path = image_path
            if img.format in ['AVIF', 'WEBP', 'HEIC', 'HEIF']:
                logger.info(f"🔄 Converting {img.format} to JPEG for compatibility...")
                # Convert to RGB if needed
                if img.mode in ('RGBA', 'LA', 'P'):
                    img = img.convert('RGB')
                
                # Save as JPEG
                import tempfile
                fd, converted_path = tempfile.mkstemp(suffix='.jpg')
                os.close(fd)
                img.save(converted_path, 'JPEG', quality=95)
                logger.info(f"✅ Converted to: {converted_path}")
            
            try:
                # Run Roboflow workflow
                logger.info(f"\n🤖 Running workflow: {self.workflow_id}...")
                
                use_cache = os.environ.get('ROBOFLOW_USE_CACHE', 'true').lower() == 'true'
                
                result = self.roboflow_client.run_workflow(
                    workspace_name=self.workspace_name,
                    workflow_id=self.workflow_id,
                    images={
                        "image": converted_path  # Use converted path
                    },
                    use_cache=use_cache
                )
                
                logger.info("✅ Workflow execution complete!")
                logger.info(f"📊 Raw result: {json.dumps(result, indent=2)[:500]}...")
                
                # Extract ingredients from workflow result
                detected_ingredients = self._extract_ingredients_from_workflow(result)
                
                if not detected_ingredients:
                    logger.warning("⚠️ No ingredients detected, using fallback")
                    detected_ingredients = ["eggs", "milk", "vegetables"]
                
                logger.info(f"\n✨ Detected Ingredients ({len(detected_ingredients)}):")
                for i, ing in enumerate(detected_ingredients, 1):
                    logger.info(f"   {i}. {ing}")
                
                # Generate recipe
                logger.info("\n🍳 Generating recipe with Groq...")
                
                recipe_data = await self.generate_recipe(
                    ingredients=detected_ingredients,
                    user_id=user_id
                )
                
                # Add metadata
                recipe_data['detected_ingredients'] = detected_ingredients
                recipe_data['source'] = 'roboflow_workflow'
                recipe_data['workspace'] = self.workspace_name
                recipe_data['workflow_id'] = self.workflow_id
                
                logger.info(f"\n✅ Recipe: {recipe_data.get('title')}")
                logger.info("=" * 60)
                
                return recipe_data
            
            finally:
                # Clean up converted file if it was created
                if converted_path != image_path:
                    try:
                        os.unlink(converted_path)
                    except:
                        pass
            
        except Exception as e:
            logger.error(f"\n❌ Analysis failed: {str(e)}")
            import traceback
            logger.error(f"Traceback:\n{traceback.format_exc()}")
            
            # Fallback
            logger.warning("\n⚠️ Using fallback recipe")
            return await self.generate_recipe(
                ingredients=["chicken", "vegetables", "rice"],
                user_id=user_id
            )
    
    def _extract_ingredients_from_workflow(self, workflow_result: Dict) -> List[str]:
        """Extract ingredients from workflow results"""
        ingredients = []
        seen = set()
    
        try:
            logger.info("\n🔍 Parsing workflow results...")
            min_confidence = float(os.environ.get('ROBOFLOW_CONFIDENCE', '0.3'))
        
            # Handle list-based workflow results
            if isinstance(workflow_result, list):
                for item in workflow_result:
                    if isinstance(item, dict):
                        # Check for detected_ingredients field (YOUR WORKFLOW OUTPUT)
                        if 'detected_ingredients' in item:
                            detected = item['detected_ingredients']
                        
                            # If it's a STRING (Gemini output), parse it
                            if isinstance(detected, str):
                                logger.info("   ✓ Found detected_ingredients as string - parsing Gemini output")
                                self._parse_gemini_output(detected, ingredients, seen, min_confidence)
                        
                            # If it's already parsed to a list
                            elif isinstance(detected, list):
                                logger.info("   ✓ Found detected_ingredients as list")
                                for ing in detected:
                                    if isinstance(ing, dict):
                                        self._extract_single_prediction(ing, ingredients, seen, min_confidence)
                    
                        # Check for google_gemini output (alternative path)
                        elif 'google_gemini' in item:
                            gemini_data = item['google_gemini']
                            gemini_output = gemini_data.get('output', '') if isinstance(gemini_data, dict) else str(gemini_data)
                            if gemini_output:
                                logger.info("   ✓ Found google_gemini output")
                                self._parse_gemini_output(gemini_output, ingredients, seen, min_confidence)
                    
                        # Standard predictions format
                        elif 'predictions' in item:
                            for pred in item['predictions']:
                                self._extract_single_prediction(pred, ingredients, seen, min_confidence)
                    
                        # Direct label/class
                        elif 'label' in item or 'class' in item:
                            self._extract_single_prediction(item, ingredients, seen, min_confidence)
        
            elif isinstance(workflow_result, dict):
                # Check for detected_ingredients in dict format
                if 'detected_ingredients' in workflow_result:
                    detected = workflow_result['detected_ingredients']
                
                    # If it's a STRING, parse it
                    if isinstance(detected, str):
                        logger.info("   ✓ Found detected_ingredients as string - parsing")
                        self._parse_gemini_output(detected, ingredients, seen, min_confidence)
                
                    # If it's a list
                    elif isinstance(detected, list):
                        logger.info("   ✓ Found detected_ingredients as list")
                        for ing in detected:
                            if isinstance(ing, dict):
                                self._extract_single_prediction(ing, ingredients, seen, min_confidence)
            
                # Check for google_gemini
                elif 'google_gemini' in workflow_result:
                    gemini_output = workflow_result['google_gemini'].get('output', '')
                    if gemini_output:
                        self._parse_gemini_output(gemini_output, ingredients, seen, min_confidence)
            
                # Check standard keys
                else:
                    for key in ['predictions', 'results', 'detections', 'output']:
                        if key in workflow_result:
                            data = workflow_result[key]
                            if isinstance(data, list):
                                for pred in data:
                                    self._extract_single_prediction(pred, ingredients, seen, min_confidence)
        
            # Limit results
            max_ingredients = int(os.environ.get('MAX_INGREDIENTS', '8'))
            
            if not ingredients:
                logger.warning("   ⚠️ No ingredients extracted!")
                logger.info(f"   Debug - workflow_result type: {type(workflow_result)}")
                logger.info(f"   Debug - workflow_result keys: {list(workflow_result.keys()) if isinstance(workflow_result, dict) else 'N/A'}")
            
            return ingredients[:max_ingredients]
        
        except Exception as e:
            logger.error(f"❌ Error parsing results: {e}")
            import traceback
            logger.error(traceback.format_exc())
            return []
    
    def _parse_gemini_output(self, gemini_output: str, ingredients: List[str], seen: set, min_confidence: float = 0.3):
        """Parse Gemini output text to extract ingredients"""
        if not gemini_output:
            return
        
        # Clean markdown code fences if present
        cleaned_output = gemini_output
        if '```json' in gemini_output or '```' in gemini_output:
            # Remove markdown code fences
            cleaned_output = gemini_output.replace('```json', '').replace('```', '').strip()
            logger.info("   ✓ Removed markdown code fences")
        
        # Try to parse as JSON first (new structured format)
        try:
            import json
            # Look for JSON array in the output
            if '[' in cleaned_output and ']' in cleaned_output:
                # Extract JSON array
                start = cleaned_output.find('[')
                end = cleaned_output.rfind(']') + 1
                json_str = cleaned_output[start:end]
                items = json.loads(json_str)
                
                if isinstance(items, list):
                    logger.info("   ✓ Found structured JSON format")
                    
                    for item in items:
                        if isinstance(item, dict) and 'label' in item:
                            label = item['label']
                            confidence = item.get('confidence', 1.0)
                            
                            # Skip low confidence items
                            if confidence < min_confidence:
                                logger.info(f"   ⊝ {label} ({confidence*100:.1f}% - below threshold)")
                                continue
                                
                            ingredient = self._clean_ingredient_name(label)
                            if ingredient and ingredient not in seen:
                                ingredients.append(ingredient)
                                seen.add(ingredient)
                                logger.info(f"   ✓ {ingredient} ({confidence*100:.1f}%)")
                    return  # Successfully parsed, exit
        except Exception as e:
            logger.warning(f"   ⚠️ JSON parse failed: {e}")
        
        # Fallback: Extract labels using regex (old format)
        import re
        label_matches = re.findall(r'"label":\s*"([^"]+)"', cleaned_output)
        
        if label_matches:
            logger.info("   ✓ Found labels in text format")
            for label in label_matches:
                ingredient = self._clean_ingredient_name(label)
                if ingredient and ingredient not in seen:
                    ingredients.append(ingredient)
                    seen.add(ingredient)
                    logger.info(f"   ✓ {ingredient}")
    
    def _extract_single_prediction(self, pred: Dict, ingredients: List[str], seen: set, min_confidence: float):
        """Extract a single prediction and add to ingredients list"""
        if not isinstance(pred, dict):
            return
        
        # Get class name
        class_name = None
        for key in ['class', 'class_name', 'label', 'name']:
            if key in pred:
                class_name = pred[key]
                break
        
        # Get confidence (default to 1.0 if not present)
        confidence = 1.0
        for key in ['confidence', 'score', 'probability']:
            if key in pred:
                confidence = float(pred[key])
                break
        
        # Add if confident enough
        if class_name and confidence >= min_confidence:
            ingredient = self._clean_ingredient_name(class_name)
            if ingredient and ingredient not in seen:
                ingredients.append(ingredient)
                seen.add(ingredient)
                logger.info(f"   ✓ {ingredient} ({confidence*100:.1f}%)")
    
    def _clean_ingredient_name(self, class_name: str) -> str:
        """Clean up ingredient names"""
        if not class_name:
            return ""
        
        # Clean up
        ingredient = str(class_name).replace('-', ' ').replace('_', ' ').title()
        
        # Common mappings
        mappings = {
            'Egg': 'Eggs',
            'Carrot': 'Carrots',
            'Potato': 'Potatoes',
            'Tomato': 'Tomatoes',
            'Onion': 'Onions',
            'Apple': 'Apples',
            'Orange': 'Oranges',
            'Banana': 'Bananas',
        }
        
        return mappings.get(ingredient, ingredient)
    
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
        """Generate a recipe using Groq AI"""
        try:
            # Build prompt
            prompt_parts = [
                "Generate a detailed, delicious recipe with the following requirements:"
            ]
            
            if ingredients:
                prompt_parts.append(f"- Available ingredients: {', '.join(ingredients)}")
            
            if dietary_restrictions:
                prompt_parts.append(f"- Dietary restrictions: {', '.join(dietary_restrictions)}")
            
            if cuisine_type:
                prompt_parts.append(f"- Cuisine style: {cuisine_type}")
            
            if meal_type:
                prompt_parts.append(f"- Meal type: {meal_type}")
            
            prompt_parts.append(f"- Servings: {servings}")
            
            if prep_time_max:
                prompt_parts.append(f"- Maximum preparation time: {prep_time_max} minutes")
            
            prompt_parts.append("""
Please respond with ONLY a JSON object in this exact format (no markdown, no code blocks):
{
  "title": "Recipe Name",
  "ingredients": ["2 cups flour", "1 lb chicken breast", "1 tbsp olive oil"],
  "instructions": ["Step 1: Prepare ingredients", "Step 2: Cook", "Step 3: Serve"],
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
                logger.warning("⚠️ No Groq API key, using fallback")
                return self._create_fallback_recipe(ingredients, servings)
            
            # Call Groq API
            payload = {
                "model": "llama-3.3-70b-versatile",
                "messages": [
                    {
                        "role": "system",
                        "content": "You are a world-class professional chef. Generate creative, practical recipes. Always respond with valid JSON only, no markdown formatting."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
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
                logger.error(f"❌ Groq API Error: {response.status_code}")
                return self._create_fallback_recipe(ingredients, servings)
            
            # Parse response
            api_data = response.json()
            ai_response = api_data["choices"][0]["message"]["content"].strip()
            
            # Clean response
            response_text = ai_response
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            
            recipe_data = json.loads(response_text.strip())
            
            return recipe_data
            
        except Exception as e:
            logger.error(f"❌ Recipe generation failed: {str(e)}")
            return self._create_fallback_recipe(ingredients, servings)
    
    async def refine_recipe(
        self,
        original_recipe: Dict[str, Any],
        feedback: str,
        feedback_history: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """Refine an existing recipe based on user feedback"""
        try:
            # Build refinement prompt with context
            prompt_parts = [
                "You are a professional chef helping refine a recipe based on user feedback.",
                "",
                "ORIGINAL RECIPE:",
                f"Title: {original_recipe.get('title')}",
                f"Ingredients: {', '.join(original_recipe.get('ingredients', []))}",
                f"Instructions: {' '.join(original_recipe.get('instructions', [])[:2])}...",
                "",
                "USER FEEDBACK:",
                f"'{feedback}'",
            ]
            
            # Add history if exists
            if feedback_history:
                prompt_parts.append("\nPREVIOUS REFINEMENTS:")
                for i, prev in enumerate(feedback_history, 1):
                    prompt_parts.append(f"{i}. {prev}")
            
            prompt_parts.append("""

    TASK: Create an IMPROVED version of the recipe that addresses the user's feedback.
    - Keep what works from the original
    - Apply the requested changes
    - Maintain recipe quality and clarity

    Return ONLY valid JSON (no markdown):
    {
    "title": "Improved Recipe Name",
    "ingredients": ["ingredient 1", "ingredient 2"],
    "instructions": ["step 1", "step 2"],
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
            
            # Call Groq API
            payload = {
                "model": "llama-3.3-70b-versatile",
                "messages": [
                    {
                        "role": "system",
                        "content": "You are a helpful chef assistant that refines recipes based on user feedback. Always return valid JSON only."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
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
            
            # Parse response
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
            
            logger.info(f"✅ Recipe refined successfully")
            return recipe_data
            
        except Exception as e:
            logger.error(f"❌ Refinement failed: {str(e)}")
            raise

    def _create_fallback_recipe(self, ingredients: Optional[List[str]] = None, servings: int = 4) -> Dict[str, Any]:
        """Create a simple fallback recipe"""
        base_ingredients = ingredients[:3] if ingredients else ["eggs", "vegetables", "cheese"]
        
        return {
            "title": f"Simple {base_ingredients[0].title()} Recipe",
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
            "nutrition": {
                "calories": "300",
                "protein": "20g", 
                "carbs": "25g",
                "fat": "10g"
            }
        }
    
    async def test_connection(self) -> Dict[str, Any]:
        """Test all AI service connections"""
        results = {}
        
        # Test Groq
        if self.groq_api_key:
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
                results["groq"] = {
                    "status": "success" if response.status_code == 200 else "error",
                    "message": "Groq API connected" if response.status_code == 200 else f"Error {response.status_code}"
                }
            except Exception as e:
                results["groq"] = {"status": "error", "message": str(e)}
        else:
            results["groq"] = {"status": "not_configured", "message": "No Groq API key"}
        
        # Test Roboflow Workflow
        if self.roboflow_api_key and hasattr(self, 'vision_ready') and self.vision_ready:
            results["roboflow_workflow"] = {
                "status": "success",
                "message": "Roboflow custom workflow initialized",
                "workspace": self.workspace_name,
                "workflow_id": self.workflow_id,
                "api_url": self.roboflow_api_url
            }
        elif self.roboflow_api_key:
            results["roboflow_workflow"] = {
                "status": "error",
                "message": "API key found but client failed to initialize"
            }
        else:
            results["roboflow_workflow"] = {
                "status": "not_configured",
                "message": "No Roboflow API key in .env"
            }
        
        return results

# Global AI service instance
ai_service = DishCoveryAI()