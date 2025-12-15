"""
Database Configuration
Handles MongoDB connection and collection references
Enhanced with RAG-ready indexes
"""

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import os

load_dotenv()

# MongoDB connection
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URI)


# Database
db = client[os.getenv("DB_NAME", "dishcovery")]

# Collections
users_collection = db["users"]
recipes_collection = db["recipes"]
favorites_collection = db["favorites"]  # Optional: separate collection for favorites

# Create indexes for performance
async def create_indexes():
    """Create database indexes on startup including for RAG optimization"""
    # User indexes
    await users_collection.create_index("email", unique=True)
    await users_collection.create_index("username")
    
    # Recipe indexes
    await recipes_collection.create_index("created_at")
    await recipes_collection.create_index("source")
    await recipes_collection.create_index("id")  # For quick recipe lookup by ID
    
    # Check if we have recipes with embeddings (for RAG monitoring)
    try:
        count = await recipes_collection.count_documents({"embedding": {"$exists": True}})
        if count > 0:
            print(f"ℹ️  Found {count} recipes with embeddings for RAG")
    except Exception:
        pass  # No recipes yet
    
    print("✅ Database indexes created")