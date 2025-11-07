from fastapi import FastAPI
from routes import recipes
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Spoonacular API",
    description="Find recipes by ingredients or search queries using Spoonacular API",
    version="1.0.0"
)

# Enable CORS for frontend access
origins = [
    "http://127.0.0.1:3000",  
    "http://localhost:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include your router
app.include_router(recipes.router)
