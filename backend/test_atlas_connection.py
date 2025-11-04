# test_atlas_connection.py
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime

# Your Atlas connection string
MONGO_URL = "mongodb+srv://snirdina03:DishCovery2024!@dishcoverydb.fkbsyax.mongodb.net/?retryWrites=true&w=majority&appName=dishcoveryDB"

async def test_atlas_connection():
    try:
        # Connect to MongoDB Atlas
        client = AsyncIOMotorClient(MONGO_URL)
        
        # Test connection
        await client.admin.command('ping')
        print("✅ Successfully connected to MongoDB Atlas!")
        
        # Get database
        db = client.dishcovery_dev
        
        # Test insert
        test_collection = db.connection_test
        result = await test_collection.insert_one({
            "message": "Hello from DishCovery team!",
            "timestamp": datetime.utcnow(),
            "test": True
        })
        print(f"✅ Test document inserted with ID: {result.inserted_id}")
        
        # Test find
        document = await test_collection.find_one({"test": True})
        print(f"✅ Test document retrieved: {document['message']}")
        
        # Count documents
        count = await test_collection.count_documents({})
        print(f"✅ Total test documents: {count}")
        
        # Clean up test data
        await test_collection.delete_many({"test": True})
        print("✅ Test data cleaned up")
        
        print("\n🎉 MongoDB Atlas is ready for your DishCovery project!")
        
    except Exception as e:
        print(f"❌ Connection failed: {e}")
        print("\n🔧 Troubleshooting tips:")
        print("1. Check your password in the connection string")
        print("2. Ensure network access is configured (0.0.0.0/0)")
        print("3. Verify the cluster is active in Atlas dashboard")
    
    finally:
        client.close()

# Run the test
if __name__ == "__main__":
    asyncio.run(test_atlas_connection())