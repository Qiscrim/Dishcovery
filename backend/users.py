"""
User Authentication and Profile Routes
Handles signup, login, profile management, and favorites
"""

from fastapi import APIRouter, HTTPException, status, Depends, UploadFile, File, Form
from fastapi.responses import FileResponse
from models import (
    UserSignup, UserLogin, UserResponse, ProfileUpdate, 
    FavoriteItem, LibraryItem, Token
)
from database import users_collection
from utils.auth import hash_password, verify_password
from utils.token import create_access_token, get_current_user
import os
import aiofiles
from datetime import datetime, timezone
from typing import List

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Upload directory for profile/background images
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ========================================
# AUTHENTICATION ENDPOINTS
# ========================================

@router.post("/signup", response_model=dict)
async def signup(user: UserSignup):
    """
    Register a new user account
    
    - **username**: Display name (3-50 characters)
    - **email**: Valid email address (used for login)
    - **password**: Password (minimum 6 characters)
    """
    # Check if email already exists
    existing_email = await users_collection.find_one({"email": user.email})
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Email already registered"
        )
    
    # Check if username already exists (optional - remove if you want duplicate usernames)
    existing_username = await users_collection.find_one({"username": user.username})
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Hash password
    hashed_pwd = hash_password(user.password)
    
    # Create new user document
    new_user = {
        "username": user.username,
        "email": user.email,
        "password": hashed_pwd,
        "favorites": [],
        "library": [],
        "profile_pic": None,
        "background_pic": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Insert into database
    await users_collection.insert_one(new_user)
    
    return {
        "message": "Account created successfully",
        "username": user.username,
        "email": user.email
    }

@router.post("/login", response_model=Token)
async def login(user: UserLogin):
    """
    Login with email and password
    
    - **email**: Your registered email
    - **password**: Your password
    
    Returns JWT access token for authenticated requests
    """
    # Find user by email
    existing_user = await users_collection.find_one({"email": user.email})
    
    # Verify user exists and password is correct
    if not existing_user or not verify_password(user.password, existing_user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Create JWT token (use email as subject)
    token = create_access_token(data={"sub": user.email})
    
    return Token(
        access_token=token,
        token_type="bearer",
        username=existing_user["username"],
        email=existing_user["email"]
    )

@router.post("/logout")
async def logout():
    """
    Logout endpoint (client should delete stored token)
    """
    return {"message": "Logged out successfully"}

# ========================================
# PROFILE ENDPOINTS
# ========================================

@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(user=Depends(get_current_user)):
    """
    Get current authenticated user's profile
    
    Requires: Authorization Bearer token
    """
    return UserResponse(
        username=user.get("username"),
        email=user.get("email"),
        profile_pic=user.get("profile_pic"),
        background_pic=user.get("background_pic"),
        favorites_count=len(user.get("favorites", [])),
        library_count=len(user.get("library", []))
    )

@router.patch("/me")
async def update_profile(payload: ProfileUpdate, user=Depends(get_current_user)):
    """
    Update user profile (currently supports username only)
    
    Requires: Authorization Bearer token
    """
    update_data = {}
    
    if payload.username:
        # Check if new username is already taken
        existing = await users_collection.find_one({
            "username": payload.username,
            "email": {"$ne": user["email"]}  # Exclude current user
        })
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )
        update_data["username"] = payload.username
    
    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid fields to update"
        )
    
    # Update user in database
    await users_collection.update_one(
        {"email": user["email"]},
        {"$set": update_data}
    )
    
    return {"message": "Profile updated successfully"}

# ========================================
# IMAGE UPLOAD ENDPOINTS
# ========================================

@router.post("/me/upload")
async def upload_image(
    kind: str = Form(...),
    file: UploadFile = File(...),
    user=Depends(get_current_user)
):
    """
    Upload profile picture or background image
    
    - **kind**: Either "profile" or "background"
    - **file**: Image file
    
    Requires: Authorization Bearer token
    """
    # Validate kind parameter
    if kind not in ("profile", "background"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Kind must be 'profile' or 'background'"
        )
    
    # Get file extension
    ext = os.path.splitext(file.filename)[1] or ".png"
    
    # Create unique filename
    filename = f"{user['email'].replace('@', '_at_').replace('.', '_')}_{kind}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    
    # Save file
    async with aiofiles.open(filepath, 'wb') as out_file:
        content = await file.read()
        await out_file.write(content)
    
    # Update user document
    field = "profile_pic" if kind == "profile" else "background_pic"
    await users_collection.update_one(
        {"email": user["email"]},
        {"$set": {field: filepath}}
    )
    
    return {
        "message": f"{kind.capitalize()} image uploaded successfully",
        "path": filepath
    }

@router.get("/image/{filename}")
async def serve_image(filename: str):
    """
    Serve uploaded profile/background images
    """
    path = os.path.join(UPLOAD_DIR, filename)
    
    if not os.path.exists(path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found"
        )
    
    return FileResponse(path)

# ========================================
# FAVORITES ENDPOINTS
# ========================================

@router.post("/favorites")
async def add_favorite(item: FavoriteItem, user=Depends(get_current_user)):
    """
    Add a recipe to user's favorites
    
    - **recipe_id**: Unique recipe identifier
    - **title**: Recipe title
    - **image_url**: Recipe image URL
    - **source**: Recipe source ("ai", "spoonacular", "fridge_ai", "fridge_db")
    
    Requires: Authorization Bearer token
    """
    # Add timestamp if not provided
    if not item.saved_at:
        item.saved_at = datetime.now(timezone.utc).isoformat()
    
    # Add to favorites (prevents duplicates with $addToSet)
    await users_collection.update_one(
        {"email": user["email"]},
        {"$addToSet": {"favorites": item.dict()}}
    )
    
    return {"message": "Added to favorites successfully"}

@router.delete("/favorites/{recipe_id}")
async def remove_favorite(recipe_id: str, user=Depends(get_current_user)):
    """
    Remove a recipe from user's favorites
    
    - **recipe_id**: Recipe identifier to remove
    
    Requires: Authorization Bearer token
    """
    await users_collection.update_one(
        {"email": user["email"]},
        {"$pull": {"favorites": {"recipe_id": recipe_id}}}
    )
    
    return {"message": "Removed from favorites successfully"}

@router.get("/favorites", response_model=List[FavoriteItem])
async def list_favorites(user=Depends(get_current_user)):
    """
    Get all user's favorite recipes
    
    Requires: Authorization Bearer token
    """
    user_doc = await users_collection.find_one(
        {"email": user["email"]},
        {"favorites": 1, "_id": 0}
    )
    
    return user_doc.get("favorites", [])

# ========================================
# LIBRARY (RECENTLY VIEWED) ENDPOINTS
# ========================================

@router.post("/library")
async def add_to_library(item: LibraryItem, user=Depends(get_current_user)):
    """
    Add a recipe to recently viewed library
    
    Automatically adds to the beginning of the list and limits to 50 items
    
    Requires: Authorization Bearer token
    """
    entry = item.dict()
    entry["viewed_at"] = entry.get("viewed_at") or datetime.now(timezone.utc).isoformat()
    
    # Add to beginning of library list
    await users_collection.update_one(
        {"email": user["email"]},
        {"$push": {"library": {"$each": [entry], "$position": 0}}}
    )
    
    # Limit to 50 most recent items
    await users_collection.update_one(
        {"email": user["email"]},
        {"$push": {"library": {"$each": [], "$slice": 50}}}
    )
    
    return {"message": "Added to library"}

@router.get("/library", response_model=List[LibraryItem])
async def get_library(user=Depends(get_current_user)):
    """
    Get user's recently viewed recipes
    
    Requires: Authorization Bearer token
    """
    user_doc = await users_collection.find_one(
        {"email": user["email"]},
        {"library": 1, "_id": 0}
    )
    
    return user_doc.get("library", [])

# ========================================
# HELP ENDPOINT
# ========================================

@router.get("/help")
async def help_info():
    """
    Get help information about using the API
    """
    return {
        "how_to_use": "Sign up with email and username, then login to receive a JWT token. Include the token in Authorization header for protected endpoints.",
        "endpoints": {
            "signup": "POST /auth/signup",
            "login": "POST /auth/login",
            "profile": "GET /auth/me",
            "favorites": "GET /auth/favorites",
            "add_favorite": "POST /auth/favorites",
            "remove_favorite": "DELETE /auth/favorites/{recipe_id}"
        },
        "contact": "For support, contact your administrator"
    }