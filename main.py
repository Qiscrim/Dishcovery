from fastapi import FastAPI
from routes import users
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="DishCovery")

app.include_router(users.router)

@app.get("/")
async def home():
    return {"message": "Welcome to DishCovery"}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
