"""
DishCovery Backend Server
Integrated authentication, recipe generation, and favorites management
"""

from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import tempfile

# Import RAG-enabled AI services
from embedding_service import embedding_service
from recipe_generator_service import RecipeGeneratorService # type: ignore
from fridge_analyzer_service import FridgeAnalyzerService
from ingredient_validator import ingredient_validator  # type: ignore

# Initialize recipe generator with RAG capability
recipe_generator = RecipeGeneratorService(embedding_service=embedding_service)

# Import Spoonacular recipes router
from SearchRecipe import router as recipes_router  # type: ignore

# Import authentication router
from users import router as auth_router # type: ignore

# Import database setup
from database import create_indexes # type: ignore

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URI', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'dishcovery')]

# Create the main app
app = FastAPI(
    title="DishCovery AI Recipe API", 
    version="2.0.0",
    description="Recipe discovery with AI, computer vision, and user authentication"
)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Initialize fridge analyzer with recipe generator
fridge_analyzer = FridgeAnalyzerService(recipe_generator_service=recipe_generator)

# Pydantic Models
class Recipe(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    ingredients: List[str]
    instructions: List[str]
    prep_time: Optional[int] = None
    cook_time: Optional[int] = None
    servings: Optional[int] = None
    image_url: Optional[str] = None
    nutrition: Optional[Dict[str, Any]] = None
    source: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    detected_ingredients: Optional[List[str]] = None

class DetectedIngredient(BaseModel):
    name: str
    confidence: float

class IngredientDetectionResponse(BaseModel):
    detected_ingredients: List[DetectedIngredient]
    total_count: int

class GenerateFromIngredientsRequest(BaseModel):
    ingredients: List[str]
    dietary_restrictions: Optional[List[str]] = None
    cuisine_type: Optional[str] = None
    meal_type: Optional[str] = None
    servings: Optional[int] = 4

class AIRecipeRequest(BaseModel):
    ingredients: Optional[List[str]] = None
    dietary_restrictions: Optional[List[str]] = None
    cuisine_type: Optional[str] = None
    meal_type: Optional[str] = None
    servings: Optional[int] = 4
    prep_time_max: Optional[int] = None

# ========================================
# STARTUP & SHUTDOWN EVENTS
# ========================================

@app.on_event("startup")
async def startup_event():
    """Initialize database indexes on startup"""
    await create_indexes()
    logging.info("âœ… Database indexes created")

@app.on_event("shutdown")
async def shutdown_db_client():
    """Close database connection on shutdown"""
    client.close()
    logging.info("ðŸ”Œ Database connection closed")

# ========================================
# ROOT ENDPOINTS
# ========================================

@api_router.get("/")
async def root():
    return {
        "message": "DishCovery AI Recipe API", 
        "status": "running",
        "version": "2.0.0",
        "services": {
            "authentication": "User signup, login, and profile management",
            "recipe_generator": "Ingredient-based AI recipe generation",
            "fridge_analyzer": "Computer vision fridge photo analysis",
            "spoonacular_search": "Real recipe search via Spoonacular API",
            "favorites": "Save and manage favorite recipes"
        },
        "endpoints": {
            "signup": "/api/auth/signup",
            "login": "/api/auth/login",
            "profile": "/api/auth/me",
            "favorites": "/api/auth/favorites",
            "generate_recipe": "/api/recipes/generate-ai",
            "detect_ingredients": "/api/recipes/detect-ingredients",
            "generate_from_ingredients": "/api/recipes/generate-from-ingredients",
            "analyze_fridge": "/api/recipes/analyze-fridge",
            "refine_recipe": "/api/recipes/refine-ai",
            "spoonacular_search": "/api/spoonacular/recipes",
            "spoonacular_generate": "/api/spoonacular/generate_recipes",
            "test_ai": "/api/ai/test",
            "health": "/api/health"
        }
    }

@api_router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy", 
        "service": "DishCovery AI",
        "components": {
            "authentication": "active",
            "recipe_generator": "active",
            "fridge_analyzer": "active",
            "spoonacular_api": "active",
            "database": "connected"
        }
    }

# Test AI connection endpoint
@api_router.get("/ai/test")
async def test_ai_connection():
    """Test all AI service connections including RAG"""
    results = {}
    
    # Test Recipe Generator (with RAG status)
    results["recipe_generator"] = await recipe_generator.test_connection()
    
    # Test Fridge Analyzer
    results["fridge_analyzer"] = await fridge_analyzer.test_connection()
    
    # Test Embedding Service (RAG)
    results["embedding_service"] = await embedding_service.test_connection()
    
    return results


# ========================================
# RAG ADMIN ENDPOINTS
# ========================================
@api_router.post("/validate-ingredients")
async def validate_ingredients_endpoint(ingredients: List[str]):
    """Validate a list of ingredients"""
    result = ingredient_validator.validate_ingredients(ingredients)
    return result

@api_router.post("/admin/generate-embeddings")
async def generate_embeddings_for_existing_recipes(force: bool = False):
    """
    Generate embeddings for all recipes in database
    
    Args:
        force: If True, regenerate embeddings even if they exist
        
    Returns:
        Statistics about embedding generation
    """
    try:
        stats = await embedding_service.embed_all_recipes(force=force)
        return {
            "status": "success",
            "message": "Embeddings generated successfully",
            "stats": stats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate embeddings: {str(e)}")

@api_router.get("/admin/embedding-status")
async def get_embedding_status():
    """Check RAG embedding service status"""
    try:
        status = await embedding_service.test_connection()
        return {
            "status": "success",
            "embedding_service": status
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ========================================
# RECIPE GENERATOR ENDPOINTS
# ========================================

@api_router.post("/recipes/generate-ai", response_model=Recipe)
async def generate_ai_recipe(request: AIRecipeRequest):
    """
    Generate a recipe from ingredient list using AI
    Uses: recipe_generator_service.py
    """
    logging.info(f"🤖– AI Recipe Generation requested")
    logging.info(f"   Ingredients: {request.ingredients}")
    
    try:
        # Use the Recipe Generator Service
        recipe_data = await recipe_generator.generate_recipe(
            ingredients=request.ingredients,
            dietary_restrictions=request.dietary_restrictions,
            cuisine_type=request.cuisine_type,
            meal_type=request.meal_type,
            servings=request.servings,
            prep_time_max=request.prep_time_max,
            user_id="anonymous"
        )
        
        # Create recipe object - image_url is now generated by the service
        recipe = Recipe(
            title=recipe_data["title"],
            ingredients=recipe_data["ingredients"],
            instructions=recipe_data["instructions"],
            prep_time=recipe_data.get("prep_time", 15),
            cook_time=recipe_data.get("cook_time", 30),
            servings=recipe_data.get("servings", 4),
            nutrition=recipe_data.get("nutrition"),
            source="ai_generated",
            image_url=recipe_data.get("image_url", "")
        )
        
        # Save to database
        recipe_dict = recipe.dict()
        await db.recipes.insert_one(recipe_dict)
        
        # Generate and add embedding for RAG
        try:
            await embedding_service.add_embedding_to_recipe(recipe.id)
        except Exception as embed_error:
            logging.warning(f"Failed to add embedding: {embed_error}")
        
        logging.info("âœ… Recipe generated and saved successfully!")
        return recipe
        
    except Exception as e:
        logging.error(f"❌ AI recipe generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate recipe: {str(e)}")

class RecipeRefinementRequest(BaseModel):
    """Request to refine an existing recipe based on feedback"""
    original_recipe: Dict[str, Any]
    feedback: str
    feedback_history: Optional[List[str]] = []

@api_router.post("/recipes/refine-ai", response_model=Recipe)
async def refine_ai_recipe(request: RecipeRefinementRequest):
    """
    Refine a recipe based on user feedback
    Uses: recipe_generator_service.py
    """
    logging.info(f"🔄 Recipe refinement requested")
    logging.info(f"   Feedback: {request.feedback}")
    
    try:
        # Use Recipe Generator Service to refine
        recipe_data = await recipe_generator.refine_recipe(
            original_recipe=request.original_recipe,
            feedback=request.feedback,
            feedback_history=request.feedback_history
        )
        
        # Create refined recipe object - image_url is now generated by the service
        recipe = Recipe(
            title=recipe_data["title"],
            ingredients=recipe_data["ingredients"],
            instructions=recipe_data["instructions"],
            prep_time=recipe_data.get("prep_time", 15),
            cook_time=recipe_data.get("cook_time", 30),
            servings=recipe_data.get("servings", 4),
            nutrition=recipe_data.get("nutrition"),
            source="ai_refined",
            image_url=recipe_data.get("image_url", "")
        )
        
        # Save to database
        recipe_dict = recipe.dict()
        recipe_dict["original_recipe_id"] = request.original_recipe.get("id")
        recipe_dict["refinement_feedback"] = request.feedback
        await db.recipes.insert_one(recipe_dict)
        
        # Generate and add embedding for RAG
        try:
            await embedding_service.add_embedding_to_recipe(recipe.id)
        except Exception as embed_error:
            logging.warning(f"Failed to add embedding: {embed_error}")
        
        logging.info(f"✅ Recipe refined: {recipe.title}")
        return recipe
        
    except Exception as e:
        logging.error(f"❌ Recipe refinement failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to refine recipe: {str(e)}")

# ========================================
# FRIDGE ANALYZER ENDPOINTS
# ========================================

@api_router.post("/recipes/detect-ingredients", response_model=IngredientDetectionResponse)
async def detect_ingredients(file: UploadFile = File(...)):
    """
    Step 1: Detect ingredients from fridge photo with confidence scores
    Uses: fridge_analyzer_service.py
    """
    logging.info(f"🔍 Ingredient detection requested")
    logging.info(f"   Filename: {file.filename}")
    
    try:
        # Validate file
        if not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File must be an image")
        
        # Read file contents
        contents = await file.read()
        
        # Validate file size (10MB max)
        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image size should be less than 10MB")
        
        # Save temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as temp_file:
            temp_file.write(contents)
            temp_file_path = temp_file.name
        
        try:
            # Detect ingredients with confidence scores
            detected = await fridge_analyzer.detect_ingredients(temp_file_path)
            
            # Convert to response model
            ingredients = [
                DetectedIngredient(name=ing['name'], confidence=ing['confidence'])
                for ing in detected
            ]
            
            logging.info(f"✅ Detected {len(ingredients)} ingredients")
            return IngredientDetectionResponse(
                detected_ingredients=ingredients,
                total_count=len(ingredients)
            )
            
        finally:
            # Clean up temp file
            try:
                os.unlink(temp_file_path)
            except Exception as cleanup_error:
                logging.warning(f"Failed to cleanup temp file: {cleanup_error}")
                
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"❌ Ingredient detection failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to detect ingredients: {str(e)}")

@api_router.post("/recipes/generate-from-ingredients", response_model=Recipe)
async def generate_recipe_from_confirmed_ingredients(request: GenerateFromIngredientsRequest):
    """
    Step 2: Generate recipe from confirmed ingredients
    Uses: fridge_analyzer_service.py -> recipe_generator_service.py
    """
    logging.info(f"👨‍🍳Recipe generation from confirmed ingredients")
    logging.info(f"   Ingredients: {request.ingredients}")
    
    try:
        # Generate recipe from confirmed ingredients
        recipe_data = await fridge_analyzer.generate_recipe_from_ingredients(
            ingredients=request.ingredients,
            dietary_restrictions=request.dietary_restrictions,
            cuisine_type=request.cuisine_type,
            user_id="anonymous"
        )
        
        # Create recipe object
        recipe = Recipe(
            title=recipe_data["title"],
            ingredients=recipe_data["ingredients"],
            instructions=recipe_data["instructions"],
            prep_time=recipe_data.get("prep_time", 15),
            cook_time=recipe_data.get("cook_time", 30),
            servings=recipe_data.get("servings", request.servings),
            nutrition=recipe_data.get("nutrition"),
            source="ai_generated_from_confirmed",
            image_url=recipe_data.get("image_url", ""),
            detected_ingredients=request.ingredients
        )
        
        # Save to database
        recipe_dict = recipe.dict()
        await db.recipes.insert_one(recipe_dict)
        
        # Generate and add embedding for RAG
        try:
            await embedding_service.add_embedding_to_recipe(recipe.id)
        except Exception as embed_error:
            logging.warning(f"Failed to add embedding: {embed_error}")
        
        logging.info(f"✅ Recipe generated from confirmed ingredients: {recipe.title}")
        return recipe
        
    except Exception as e:
        logging.error(f"❌ Recipe generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate recipe: {str(e)}")

# ========================================
# LEGACY FRIDGE ANALYZER ENDPOINT
# ========================================

@api_router.post("/recipes/analyze-fridge", response_model=Recipe)
async def analyze_fridge_photo(file: UploadFile = File(...)):
    """
    Legacy endpoint: Analyze fridge photo and generate recipe in one step
    Uses: fridge_analyzer_service.py
    """
    logging.info(f"📸 Fridge photo analysis requested (legacy endpoint)")
    logging.info(f"   Filename: {file.filename}")
    
    try:
        # Validate file
        if not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File must be an image")
        
        # Read file contents
        contents = await file.read()
        
        # Validate file size (10MB max)
        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image size should be less than 10MB")
        
        # Save temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as temp_file:
            temp_file.write(contents)
            temp_file_path = temp_file.name
        
        try:
            # Use Fridge Analyzer Service (legacy complete workflow)
            recipe_data = await fridge_analyzer.analyze_fridge_photo(
                image_path=temp_file_path,
                user_id="anonymous"
            )
            
            # Create recipe
            recipe = Recipe(
                title=recipe_data["title"],
                ingredients=recipe_data["ingredients"],
                instructions=recipe_data["instructions"],
                prep_time=recipe_data.get("prep_time", 15),
                cook_time=recipe_data.get("cook_time", 30),
                servings=recipe_data.get("servings", 4),
                nutrition=recipe_data.get("nutrition"),
                detected_ingredients=recipe_data.get("detected_ingredients", []),
                source="ai_generated_from_photo",
                image_url=recipe_data.get("image_url", "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&h=400&fit=crop")
            )
            
            # Save to database
            recipe_dict = recipe.dict()
            await db.recipes.insert_one(recipe_dict)
            
            # Generate and add embedding for RAG
            try:
                await embedding_service.add_embedding_to_recipe(recipe.id)
            except Exception as embed_error:
                logging.warning(f"Failed to add embedding: {embed_error}")
            
            logging.info(f"✅ Recipe generated from fridge photo: {recipe.title}")
            return recipe
            
        finally:
            # Clean up temp file
            try:
                os.unlink(temp_file_path)
            except Exception as cleanup_error:
                logging.warning(f"Failed to cleanup temp file: {cleanup_error}")
                
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"❌  Fridge photo analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze photo: {str(e)}")

@api_router.get("/recipes/{recipe_id}", response_model=Recipe)
async def get_recipe_by_id(recipe_id: str):
    """
    Get a recipe by its ID from the database
    Useful for fetching full details of saved AI-generated recipes
    """
    logging.info(f"📖 Fetching recipe with ID: {recipe_id}")
    
    try:
        # Try to find recipe in database
        recipe = await db.recipes.find_one({"id": recipe_id})
        
        if not recipe:
            raise HTTPException(
                status_code=404, 
                detail=f"Recipe with ID {recipe_id} not found"
            )
        
        # Convert MongoDB document to Recipe model
        recipe_data = Recipe(
            id=recipe["id"],
            title=recipe["title"],
            ingredients=recipe["ingredients"],
            instructions=recipe["instructions"],
            prep_time=recipe.get("prep_time"),
            cook_time=recipe.get("cook_time"),
            servings=recipe.get("servings"),
            image_url=recipe.get("image_url"),
            nutrition=recipe.get("nutrition"),
            source=recipe["source"],
            created_at=recipe["created_at"],
            detected_ingredients=recipe.get("detected_ingredients")
        )
        
        logging.info(f"✅ Recipe found: {recipe_data.title}")
        return recipe_data
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"❌ Error fetching recipe: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Failed to fetch recipe: {str(e)}"
        )
# ========================================
# INCLUDE ROUTERS
# ========================================

# Include the main API router
app.include_router(api_router)

# Include authentication router (with /api/auth prefix)
app.include_router(auth_router, prefix="/api")

# Include Spoonacular recipes router (with /api/spoonacular prefix)
app.include_router(recipes_router, prefix="/api/spoonacular", tags=["spoonacular"])

# ========================================
# CORS MIDDLEWARE
# ========================================

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],  # Add your frontend URLs
    allow_methods=["*"],
    allow_headers=["*"],
)

# ========================================
# LOGGING CONFIGURATION
# ========================================

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ========================================
# MAIN ENTRY POINT
# ========================================

if __name__ == "__main__":
    import uvicorn
    print("=" * 60)
    print("🚀  Starting DishCovery AI Recipe Server v2.0...")
    print("=" * 60)
    print("📦 Services loaded:")
    print("   ✅  Authentication (signup, login, favorites)")
    print("   ✅  Recipe Generator (ingredient-based AI)")
    print("   ✅  Fridge Analyzer (computer vision)")
    print("   ✅  Spoonacular API (real recipe search)")
    print("   🖼️ AI Image Generation (Pollinations.ai)")
    print()
    print("🔗 API will be available at: http://localhost:8000")
    print("📖 Docs available at: http://localhost:8000/docs")
    print()
    print("🧪 Test endpoints:")
    print("   • Signup: http://localhost:8000/api/auth/signup")
    print("   • Login: http://localhost:8000/api/auth/login")
    print("   • Profile: http://localhost:8000/api/auth/me")
    print("   • Favorites: http://localhost:8000/api/auth/favorites")
    print("   • Test AI: http://localhost:8000/api/ai/test")
    print("   • Generate Recipe: http://localhost:8000/api/recipes/generate-ai")
    print("=" * 60)
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)