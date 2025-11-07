from pydantic import BaseModel, EmailStr
from typing import List, Optional

class User(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ProfileUpdate(BaseModel):
    username: Optional[str] = None

class FavoriteItem(BaseModel):
    recipe_id: str
    title: Optional[str] = None

class LibraryItem(BaseModel):
    recipe_id: str
    title: Optional[str] = None
    viewed_at: Optional[str] = None 
