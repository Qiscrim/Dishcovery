import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from recipe_generator_service import RecipeGeneratorService
import os
from dotenv import load_dotenv

load_dotenv()

async def test():
    # Connect to DB
    mongo_url = os.environ.get('MONGO_URI', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ.get('DB_NAME', 'dishcovery')]
    
    # Create service
    service = RecipeGeneratorService(db=db)
    
    # Test generation
    print("Testing recipe generation...")
    result = await service.generate_recipe(
        ingredients=["chicken", "rice", "garlic"],
        servings=4
    )
    
    print("\n✅ Recipe generated!")
    print(f"Title: {result.get('title')}")
    print(f"Keys in result: {list(result.keys())}")
    print(f"Ingredients count: {len(result.get('ingredients', []))}")
    print(f"Instructions count: {len(result.get('instructions', []))}")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(test())