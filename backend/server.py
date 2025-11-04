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

# Import AI service
from ai_service import ai_service

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'dishcovery')]

# Create the main app
app = FastAPI(title="DishCovery AI Recipe API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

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

class AIRecipeRequest(BaseModel):
    ingredients: Optional[List[str]] = None
    dietary_restrictions: Optional[List[str]] = None
    cuisine_type: Optional[str] = None
    meal_type: Optional[str] = None
    servings: Optional[int] = 4
    prep_time_max: Optional[int] = None

# Root endpoint
@api_router.get("/")
async def root():
    return {
        "message": "DishCovery AI Recipe API", 
        "status": "running",
        "endpoints": {
            "generate_recipe": "/api/recipes/generate-ai",
            "analyze_fridge": "/api/recipes/analyze-fridge",
            "test_ai": "/api/ai/test",
            "health": "/api/health"
        }
    }

@api_router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "AI Recipe Generator"}

# Test AI connection endpoint
@api_router.get("/ai/test")
async def test_ai_connection():
    """Test Emergent LLM API connection"""
    result = await ai_service.test_connection()
    return result

# AI Recipe Generation endpoint (NO AUTH REQUIRED)
@api_router.post("/recipes/generate-ai", response_model=Recipe)
async def generate_ai_recipe(request: AIRecipeRequest):
    """Generate a recipe using Groq LLM"""
    logging.info(f"🤖 AI Recipe Generation requested")
    
    try:
        # Use the AI service
        recipe_data = await ai_service.generate_recipe(
            ingredients=request.ingredients,
            dietary_restrictions=request.dietary_restrictions,
            cuisine_type=request.cuisine_type,
            meal_type=request.meal_type,
            servings=request.servings,
            prep_time_max=request.prep_time_max,
            user_id="anonymous"
        )
        
        # Create recipe object
        recipe = Recipe(
            title=recipe_data["title"],
            ingredients=recipe_data["ingredients"],
            instructions=recipe_data["instructions"],
            prep_time=recipe_data.get("prep_time", 15),
            cook_time=recipe_data.get("cook_time", 30),
            servings=recipe_data.get("servings", 4),
            nutrition=recipe_data.get("nutrition"),
            source="ai_generated",
            image_url="https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&h=400&fit=crop"
        )
        
        # Save to database
        recipe_dict = recipe.dict()
        await db.recipes.insert_one(recipe_dict)
        
        logging.info("✅ Recipe generated and saved successfully!")
        return recipe
        
    except Exception as e:
        logging.error(f"❌ AI recipe generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate recipe: {str(e)}")

# Fridge Photo Analysis endpoint
@api_router.post("/recipes/analyze-fridge", response_model=Recipe)
async def analyze_fridge_photo(file: UploadFile = File(...)):
    """Analyze fridge photo using Google Gemini Vision and generate recipe"""
    logging.info(f"📸 Fridge photo analysis requested")
    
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
            # Analyze with Google Gemini Vision
            recipe_data = await ai_service.analyze_fridge_photo(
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
                image_url="https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&h=400&fit=crop"
            )
            
            # Save to database
            recipe_dict = recipe.dict()
            await db.recipes.insert_one(recipe_dict)
            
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
        logging.error(f"❌ Fridge photo analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze photo: {str(e)}")

class RecipeRefinementRequest(BaseModel):
    """Request to refine an existing recipe based on feedback"""
    original_recipe: Dict[str, Any]  # The current recipe
    feedback: str  # User's feedback/changes
    feedback_history: Optional[List[str]] = []  # Previous feedbacks

@api_router.post("/recipes/refine-ai", response_model=Recipe)
async def refine_ai_recipe(request: RecipeRefinementRequest):
    """Refine a recipe based on user feedback"""
    logging.info(f"🔄 Recipe refinement requested")
    logging.info(f"   Feedback: {request.feedback}")
    
    try:
        # Build context-aware prompt with original recipe + feedback
        recipe_data = await ai_service.refine_recipe(
            original_recipe=request.original_recipe,
            feedback=request.feedback,
            feedback_history=request.feedback_history
        )
        
        # Create refined recipe object
        recipe = Recipe(
            title=recipe_data["title"],
            ingredients=recipe_data["ingredients"],
            instructions=recipe_data["instructions"],
            prep_time=recipe_data.get("prep_time", 15),
            cook_time=recipe_data.get("cook_time", 30),
            servings=recipe_data.get("servings", 4),
            nutrition=recipe_data.get("nutrition"),
            source="ai_refined",
            image_url=request.original_recipe.get("image_url", "")
        )
        
        # Save to database
        recipe_dict = recipe.dict()
        recipe_dict["original_recipe_id"] = request.original_recipe.get("id")
        recipe_dict["refinement_feedback"] = request.feedback
        await db.recipes.insert_one(recipe_dict)
        
        logging.info(f"✅ Recipe refined: {recipe.title}")
        return recipe
        
    except Exception as e:
        logging.error(f"❌ Recipe refinement failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to refine recipe: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting DishCovery AI Recipe Server...")
    print("📍 API will be available at: http://localhost:8000")
    print("📖 Docs available at: http://localhost:8000/docs")
    print("🧪 Test AI: http://localhost:8000/api/ai/test")
    print("📸 Fridge Analyzer: http://localhost:8000/api/recipes/analyze-fridge")
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)