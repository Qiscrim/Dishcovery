"""
Fridge Analyzer Service
Handles computer vision analysis of refrigerator photos using Roboflow workflows
WITH ingredient confirmation feature and non-food item filtering
"""

import os
import json
import logging
from typing import List, Optional, Dict, Any, Set
from pathlib import Path
from dotenv import load_dotenv
import requests
from PIL import Image
import tempfile

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logger = logging.getLogger(__name__)

# ========================================
# NON-FOOD ITEM BLACKLIST
# ========================================

NON_FOOD_BLACKLIST: Set[str] = {
    # Household items
    "table", "chair", "desk", "couch", "sofa", "bed", "lamp", "light",
    "door", "window", "wall", "floor", "ceiling", "shelf", "cabinet",
    "drawer", "curtain", "rug", "carpet", "pillow", "blanket",
    
    # Electronics
    "phone", "smartphone", "iphone", "android", "tablet", "ipad",
    "computer", "laptop", "keyboard", "mouse", "monitor", "screen",
    "tv", "television", "remote", "camera", "speaker", "headphones",
    "charger", "cable", "wire", "cord", "adapter", "battery",
    
    # Office supplies
    "eraser", "pencil", "pen", "marker", "highlighter", "crayon",
    "paper", "notebook", "book", "magazine", "newspaper",
    "stapler", "scissors", "tape", "glue", "ruler", "calculator",
    "folder", "binder", "envelope", "stamp", "clip", "paperclip",
    
    # Kitchen non-food
    "plate", "bowl", "cup", "glass", "mug", "utensil", "fork", "spoon",
    "knife", "chopsticks", "napkin", "towel", "sponge", "soap",
    "pan", "pot", "lid", "container", "tupperware", "box", "bag",
    "bottle", "jar", "can", "wrapper", "package", "label",
    "refrigerator", "fridge", "freezer", "microwave", "oven", "stove",
    "toaster", "blender", "mixer", "dishwasher", "sink",
    
    # Personal items
    "wallet", "purse", "backpack", "key", "keys", "ring",
    "watch", "glasses", "sunglasses", "hat", "cap", "shoe", "shoes",
    "sock", "socks", "shirt", "pants", "jacket", "coat",
    
    # Toys and misc
    "toy", "ball", "doll", "game", "puzzle", "card", "dice",
    "plant", "flower", "pot", "vase", "picture", "frame", "mirror",
    "clock", "calendar", "sign", "poster", "decoration",
    
    # People/animals
    "person", "people", "hand", "finger", "face", "arm", "leg",
    "dog", "cat", "pet", "animal", "bird",
    
    # Generic non-descriptive
    "object", "thing", "item", "stuff", "material", "unknown",
    "other", "misc", "miscellaneous", "background", "foreground",
}


class FridgeAnalyzerService:
    """Service for analyzing fridge photos and detecting ingredients using Roboflow + Gemini"""
    
    def __init__(self, recipe_generator_service=None):
        """
        Initialize Fridge Analyzer with Roboflow workflow
        
        Args:
            recipe_generator_service: Instance of RecipeGeneratorService for generating recipes
        """
        # Roboflow workflow configuration
        self.roboflow_api_key = os.environ.get('ROBOFLOW_API_KEY', '')
        self.roboflow_api_url = os.environ.get('ROBOFLOW_API_URL', 'http://localhost:9001')
        self.workspace_name = os.environ.get('ROBOFLOW_WORKSPACE', 'dishcovery-psy06')
        self.workflow_id = os.environ.get('ROBOFLOW_WORKFLOW_ID', 'custom-workflow-2')
        
        # Recipe generator for creating recipes from detected ingredients
        self.recipe_generator = recipe_generator_service
        
        # Initialize Roboflow workflow client
        if self.roboflow_api_key:
            logger.info("🤖 Fridge Analyzer - Initializing Roboflow Custom Workflow...")
            self._init_roboflow_client()
        else:
            logger.warning("⚠️ Fridge Analyzer - No Roboflow API key found")
            logger.info("💡 Add ROBOFLOW_API_KEY to .env file")
            self.roboflow_client = None
    
    def _init_roboflow_client(self):
        """Initialize Roboflow workflow client"""
        try:
            from inference_sdk import InferenceHTTPClient
            
            logger.info(f"📦 Connecting to Roboflow workflow...")
            logger.info(f"   Workspace: {self.workspace_name}")
            logger.info(f"   Workflow ID: {self.workflow_id}")
            logger.info(f"   API URL: {self.roboflow_api_url}")
            
            # Initialize client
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
    
    # ========================================
    # NON-FOOD ITEM FILTERING
    # ========================================
    
    def _is_food_item(self, name: str) -> bool:
        """
        Check if a detected item is likely a food item
        
        Args:
            name: The detected item name
            
        Returns:
            True if likely food, False if definitely not food
        """
        if not name:
            return False
        
        cleaned = name.lower().strip()
        
        # Check direct match in blacklist
        if cleaned in NON_FOOD_BLACKLIST:
            logger.debug(f"🚫 Filtered (blacklist match): '{name}'")
            return False
        
        # Check for partial matches in blacklist
        for non_food in NON_FOOD_BLACKLIST:
            if non_food in cleaned:
                logger.debug(f"🚫 Filtered (contains '{non_food}'): '{name}'")
                return False
            if cleaned in non_food and len(cleaned) > 3:
                logger.debug(f"🚫 Filtered (subset of '{non_food}'): '{name}'")
                return False
        
        return True
    
    # ========================================
    # Ingredient Detection with Confidence Scores
    # ========================================
    
    async def detect_ingredients(self, image_path: str) -> List[Dict[str, any]]:
        """
        Detect ingredients from a fridge photo with confidence scores
        This is Step 1 of the new two-step workflow
        
        Args:
            image_path: Path to the fridge image
            
        Returns:
            List of detected ingredients with confidence scores
            Example: [
                {"name": "eggs", "confidence": 0.95},
                {"name": "milk", "confidence": 0.88}
            ]
        """
        try:
            if not self.roboflow_client or not self.vision_ready:
                raise ValueError("Roboflow workflow not available. Install: pip install inference-sdk")
            
            logger.info("🔍 Detecting ingredients with confidence scores...")
            logger.info(f"📁 Image: {image_path}")
            
            # Validate image
            if not os.path.exists(image_path):
                raise FileNotFoundError(f"Image not found: {image_path}")
            
            # Load and convert image if needed
            img = Image.open(image_path)
            logger.info(f"🖼️  Image Size: {img.size}, Format: {img.format}")
            
            converted_path = image_path
            if img.format in ['AVIF', 'WEBP', 'HEIC', 'HEIF']:
                logger.info(f"🔄 Converting {img.format} to JPEG...")
                if img.mode in ('RGBA', 'LA', 'P'):
                    img = img.convert('RGB')
                
                fd, converted_path = tempfile.mkstemp(suffix='.jpg')
                os.close(fd)
                img.save(converted_path, 'JPEG', quality=95)
                logger.info(f"✅ Converted to: {converted_path}")
            
            try:
                # Run Roboflow workflow to get prediction of ingredients
                logger.info(f"🤖 Running workflow: {self.workflow_id}...")
                
                use_cache = os.environ.get('ROBOFLOW_USE_CACHE', 'true').lower() == 'true'
                
                result = self.roboflow_client.run_workflow(
                    workspace_name=self.workspace_name,
                    workflow_id=self.workflow_id,
                    images={"image": converted_path},
                    use_cache=use_cache
                )
                
                logger.info("✅ Workflow execution complete!")
                
                # Debug: Log the structure of the result
                logger.info(f"📊 Result type: {type(result)}")
                if isinstance(result, list):
                    logger.info(f"   List length: {len(result)}")
                    if len(result) > 0:
                        logger.info(f"   First item type: {type(result[0])}")
                        if isinstance(result[0], dict):
                            logger.info(f"   First item keys: {list(result[0].keys())}")
                elif isinstance(result, dict):
                    logger.info(f"   Dict keys: {list(result.keys())}")
                
                # Show a preview of the result
                import json
                result_preview = json.dumps(result, indent=2)[:1000]
                logger.info(f"📋 Result preview:\n{result_preview}...")
                
                # Extract ingredients WITH confidence scores AND filter non-food items
                detected_ingredients = self._extract_ingredients_with_confidence(result)
                
                if not detected_ingredients:
                    logger.warning("⚠️ No ingredients detected")
                    detected_ingredients = []
                
                logger.info(f"\n✨ Detected {len(detected_ingredients)} valid food ingredients:")
                for ing in detected_ingredients:
                    logger.info(f"   • {ing['name']}: {ing['confidence']:.2f}")
                
                return detected_ingredients
            
            finally:
                # Clean up converted file
                if converted_path != image_path:
                    try:
                        os.unlink(converted_path)
                    except Exception:
                        pass
            
        except Exception as e:
            logger.error(f"❌ Ingredient detection failed: {str(e)}")
            raise Exception(f"Failed to detect ingredients: {str(e)}")
    
    def _extract_ingredients_with_confidence(self, workflow_result) -> List[Dict[str, any]]:
        """
        Inspects the result returned by the vision model, determines the format (Roboflow, Gemini, etc),
        and extracts all ingredient predictions with confidence scores.
        FILTERS OUT non-food items automatically.
        
        Args:
            workflow_result: Raw result from Roboflow workflow (can be dict or list)
            
        Returns:
            List of dicts with 'name' and 'confidence' keys (only valid food items)
        """
        ingredients_with_confidence = []
        seen = set()
        min_confidence = float(os.environ.get('MIN_CONFIDENCE', '0.3'))
        
        try:
            logger.info("\n📋 Extracting ingredients with confidence scores...")
            logger.info(f"   Result type: {type(workflow_result)}")
            
            # Handle both dict and list responses
            items_to_process = []
            
            if isinstance(workflow_result, dict):
                # Dictionary response - iterate through values
                for output_key, output_value in workflow_result.items():
                    logger.info(f"   Processing key: {output_key}, type: {type(output_value)}")
                    if isinstance(output_value, list):
                        items_to_process.extend(output_value)
                    elif isinstance(output_value, dict):
                        items_to_process.append(output_value)
                        
            elif isinstance(workflow_result, list):
                # List response - use directly
                logger.info(f"   Processing list with {len(workflow_result)} items")
                items_to_process = workflow_result
            else:
                logger.warning(f"   Unexpected result type: {type(workflow_result)}")
                return []
            
            # Process each item
            for item in items_to_process:
                if not isinstance(item, dict):
                    continue
                
                logger.info(f"   Item keys: {list(item.keys())}")
                
                # Check for different Gemini output formats
                output_text = None
                
                # Format 1: google_gemini.output
                if 'google_gemini' in item:
                    gemini_data = item['google_gemini']
                    if isinstance(gemini_data, dict) and 'output' in gemini_data:
                        output_text = gemini_data['output']
                        logger.info(f"   Found google_gemini.output: {output_text[:100]}...")
                
                # Format 2: gemini_output or llm_output (direct)
                if not output_text and ('gemini_output' in item or 'llm_output' in item):
                    output_text = item.get('gemini_output') or item.get('llm_output', '')
                    if output_text:
                        logger.info(f"   Found gemini_output: {output_text[:100]}...")
                
                # Parse the output if found
                if output_text:
                    self._parse_gemini_with_confidence(
                        output_text, 
                        ingredients_with_confidence, 
                        seen, 
                        min_confidence
                    )
                
                # Check for predictions list
                if 'predictions' in item:
                    predictions = item['predictions']
                    logger.info(f"   Found predictions: {len(predictions) if isinstance(predictions, list) else 'not a list'}")
                    if isinstance(predictions, list):
                        for pred in predictions:
                            self._extract_single_prediction_with_confidence(
                                pred, 
                                ingredients_with_confidence, 
                                seen, 
                                min_confidence
                            )
                
                # Check for nested data
                if 'data' in item:
                    data = item['data']
                    logger.info(f"   Found data field, type: {type(data)}")
                    if isinstance(data, dict) and 'predictions' in data:
                        for pred in data['predictions']:
                            self._extract_single_prediction_with_confidence(
                                pred, 
                                ingredients_with_confidence, 
                                seen, 
                                min_confidence
                            )
                    elif isinstance(data, list):
                        for pred in data:
                            self._extract_single_prediction_with_confidence(
                                pred, 
                                ingredients_with_confidence, 
                                seen, 
                                min_confidence
                            )
            
            # Limit results
            max_ingredients = int(os.environ.get('MAX_INGREDIENTS', '15'))
            
            # Sort by confidence (highest first)
            ingredients_with_confidence.sort(key=lambda x: x['confidence'], reverse=True)
            
            logger.info(f"   ✅ Extracted {len(ingredients_with_confidence)} valid food ingredients total")
            
            return ingredients_with_confidence[:max_ingredients]
        
        except Exception as e:
            logger.error(f"❌ Error parsing workflow results: {e}")
            import traceback
            logger.error(f"   Traceback: {traceback.format_exc()}")
            return []
    
    def _parse_gemini_with_confidence(
        self, 
        gemini_output: str, 
        ingredients_list: List[Dict], 
        seen: set, 
        min_confidence: float
    ):
        """Parse Gemini model output to extract ingredient names and their confidence scores.
        Filters out non-food items automatically."""
        if not gemini_output:
            return
        
        cleaned_output = gemini_output.replace('```json', '').replace('```', '').strip()
        
        try:
            # Try parsing as JSON
            if '[' in cleaned_output and ']' in cleaned_output:
                start = cleaned_output.find('[')
                end = cleaned_output.rfind(']') + 1
                json_str = cleaned_output[start:end]
                items = json.loads(json_str)
                
                if isinstance(items, list):
                    for item in items:
                        if isinstance(item, dict) and 'label' in item:
                            label = item['label']
                            confidence = item.get('confidence', 0.8)  # Default to 0.8 for Gemini
                            
                            if confidence < min_confidence:
                                continue
                            
                            ingredient_name = self._clean_ingredient_name(label)
                            
                            # *** FILTER NON-FOOD ITEMS ***
                            if not self._is_food_item(ingredient_name):
                                logger.info(f"   🚫 Filtered non-food from Gemini: '{ingredient_name}'")
                                continue
                            
                            if ingredient_name and ingredient_name not in seen:
                                ingredients_list.append({
                                    "name": ingredient_name,
                                    "confidence": float(confidence)
                                })
                                seen.add(ingredient_name)
                    return
        except json.JSONDecodeError:
            pass
        
        # Fallback: Extract labels using regex
        import re
        label_matches = re.findall(r'"label":\s*"([^"]+)"', cleaned_output)
        
        for label in label_matches:
            ingredient_name = self._clean_ingredient_name(label)
            
            # *** FILTER NON-FOOD ITEMS ***
            if not self._is_food_item(ingredient_name):
                logger.info(f"   🚫 Filtered non-food (regex): '{ingredient_name}'")
                continue
            
            if ingredient_name and ingredient_name not in seen:
                ingredients_list.append({
                    "name": ingredient_name,
                    "confidence": 0.75  # Default confidence for regex extraction
                })
                seen.add(ingredient_name)
    
    def _extract_single_prediction_with_confidence(
        self, 
        pred: Dict, 
        ingredients_list: List[Dict], 
        seen: set, 
        min_confidence: float
    ):
        """Extract a single prediction with confidence score. Filters non-food items."""
        if not isinstance(pred, dict):
            return
        
        # Get class name
        class_name = None
        for key in ['class', 'class_name', 'label', 'name']:
            if key in pred:
                class_name = pred[key]
                break
        
        # Get confidence
        confidence = 0.8  # Default
        for key in ['confidence', 'score', 'probability']:
            if key in pred:
                confidence = float(pred[key])
                break
        
        if class_name and confidence >= min_confidence:
            ingredient_name = self._clean_ingredient_name(class_name)
            
            # *** FILTER NON-FOOD ITEMS ***
            if not self._is_food_item(ingredient_name):
                logger.info(f"   🚫 Filtered non-food prediction: '{ingredient_name}'")
                return
            
            if ingredient_name and ingredient_name not in seen:
                ingredients_list.append({
                    "name": ingredient_name,
                    "confidence": float(confidence)
                })
                seen.add(ingredient_name)
    
    # ========================================
    # Generate Recipe from Confirmed Ingredients 
    # ========================================
    
    async def generate_recipe_from_ingredients(
        self,
        ingredients: List[str],
        user_id: str = "anonymous",
        dietary_restrictions: Optional[List[str]] = None,
        cuisine_type: Optional[str] = None
    ) -> Dict:
        """
        Generate a recipe from confirmed ingredients (Step 2 of new workflow)
        
        Args:
            ingredients: List of confirmed ingredient names
            user_id: User identifier
            dietary_restrictions: Optional dietary restrictions
            cuisine_type: Optional cuisine preference
            
        Returns:
            Recipe data dictionary
        """
        try:
            logger.info(f"👨‍🍳 Generating recipe from {len(ingredients)} confirmed ingredients")
            logger.info(f"   Ingredients: {ingredients}")
            
            if self.recipe_generator:
                recipe_data = await self.recipe_generator.generate_recipe(
                    ingredients=ingredients,
                    dietary_restrictions=dietary_restrictions,
                    cuisine_type=cuisine_type,
                    user_id=user_id
                )
                return recipe_data
            else:
                raise Exception("No recipe generator configured")
                
        except Exception as e:
            logger.error(f"❌ Recipe generation failed: {str(e)}")
            raise Exception(f"Failed to generate recipe: {str(e)}")
    
    # ========================================
    # LEGACY: Original One-Step Method
    # ========================================
    
    async def analyze_fridge_photo(
        self, 
        image_path: str, 
        user_id: str = "anonymous"
    ) -> Dict[str, Any]:
        """
        LEGACY METHOD: Analyze fridge photo and generate recipe in one step
        This is kept for backward compatibility
        
        For the new two-step workflow, use:
        1. detect_ingredients() - returns ingredients with confidence
        2. generate_recipe_from_ingredients() - creates recipe from confirmed list
        """
        try:
            if not self.roboflow_client or not self.vision_ready:
                raise ValueError("Roboflow workflow not available")
            
            logger.info("=" * 60)
            logger.info("🔍 LEGACY WORKFLOW - One-Step Fridge Analysis")
            logger.info("=" * 60)
            
            # Step 1: Detect ingredients (without confidence for compatibility)
            detected_with_confidence = await self.detect_ingredients(image_path)
            detected_ingredients = [ing['name'] for ing in detected_with_confidence]
            
            if not detected_ingredients:
                logger.warning("⚠️ No ingredients detected, using fallback")
                detected_ingredients = ["eggs", "milk", "vegetables"]
            
            # Step 2: Generate recipe
            if self.recipe_generator:
                recipe_data = await self.recipe_generator.generate_recipe(
                    ingredients=detected_ingredients,
                    user_id=user_id
                )
                
                recipe_data['detected_ingredients'] = detected_ingredients
                recipe_data['source'] = 'roboflow_workflow'
                
                logger.info(f"\n✅ Recipe Generated: {recipe_data.get('title')}")
                return recipe_data
            else:
                return {
                    "detected_ingredients": detected_ingredients,
                    "message": "Ingredients detected but no recipe generator configured"
                }
            
        except Exception as e:
            logger.error(f"\n❌ Fridge analysis failed: {str(e)}")
            raise
    
    def _clean_ingredient_name(self, class_name: str) -> str:
        """Clean up and standardize ingredient names"""
        if not class_name:
            return ""
        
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
    
    async def test_connection(self) -> Dict[str, Any]:
        """Test Roboflow workflow connection"""
        if not self.roboflow_api_key:
            return {
                "status": "not_configured",
                "message": "No Roboflow API key found in environment"
            }
        
        if self.vision_ready and self.roboflow_client:
            return {
                "status": "success",
                "message": "Fridge Analyzer - Roboflow workflow ready",
                "workspace": self.workspace_name,
                "workflow_id": self.workflow_id,
                "api_url": self.roboflow_api_url,
                "non_food_filter": "enabled",
                "blacklist_size": len(NON_FOOD_BLACKLIST)
            }
        else:
            return {
                "status": "error",
                "message": "Roboflow API key found but client failed to initialize"
            }