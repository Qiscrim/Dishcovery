"""
Pydantic Models for Authentication and Favorites
"""

from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime

# ========================================
# USER MODELS
# ========================================

class UserSignup(BaseModel):
    """Model for user registration"""
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    """Model for user login"""
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    """Model for user data returned to frontend"""
    username: str
    email: str
    profile_pic: Optional[str] = None
    background_pic: Optional[str] = None
    favorites_count: int = 0
    library_count: int = 0

class ProfileUpdate(BaseModel):
    """Model for updating user profile"""
    username: Optional[str] = Field(None, min_length=3, max_length=50)

# ========================================
# FAVORITES MODELS
# ========================================

class FavoriteItem(BaseModel):
    """Model for adding recipe to favorites"""
    recipe_id: str
    title: str
    image_url: Optional[str] = None
    source: str  # "ai", "spoonacular", "fridge_ai", "fridge_db"
    saved_at: Optional[str] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "recipe_id": "123",
                "title": "Delicious Pasta",
                "image_url": "https://example.com/image.jpg",
                "source": "ai"
            }
        }

class FavoriteResponse(BaseModel):
    """Model for favorite recipe returned from database"""
    recipe_id: str
    title: str
    image_url: Optional[str] = None
    source: str
    saved_at: str

# ========================================
# LIBRARY MODELS (Recently Viewed)
# ========================================

class LibraryItem(BaseModel):
    """Model for adding recipe to recently viewed library"""
    recipe_id: str
    title: str
    image_url: Optional[str] = None
    source: str
    viewed_at: Optional[str] = None

# ========================================
# TOKEN MODELS
# ========================================

class Token(BaseModel):
    """Model for JWT token response"""
    access_token: str
    token_type: str = "bearer"
    username: str
    email: str

class TokenData(BaseModel):
    """Model for JWT token payload data"""
    email: Optional[str] = None