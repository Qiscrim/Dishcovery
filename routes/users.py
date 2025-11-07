from fastapi import APIRouter, HTTPException, status, Depends, UploadFile, File, Form
from fastapi import Body
from fastapi.responses import FileResponse
from models import User, UserLogin, ProfileUpdate, FavoriteItem, LibraryItem
from database import users_collection
from utils.auth import hash_password, verify_password
from utils.token import create_access_token, get_current_user
import os
import aiofiles
from datetime import datetime
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/users", tags=["Users"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok = True)

users_db = {}

class User(BaseModel):
    username: str
    password: str
    profile_pic: Optional[str] = None
    background_pic: Optional[str] = None


# Signup
@router.post("/signup")
async def signup(user: User):
    existing_user = await users_collection.find_one({"username": user.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    hashed_pwd = hash_password(user.password)
    new_user = {"username": user.username, "password": hashed_pwd}
    await users_collection.insert_one(new_user)
    return {"message": "User created successfully"}

"""
    hashed_pwd = hash_password(user.password)
    new_user = {
        "username": user.username,
        "email": user.email,
        "password": hashed_pwd,
        "favorites": [],
        "library": [],
        "profile_pic": None,
        "background_pic": None,
        "created_at": datetime.utcnow().isoformat()
            }
    await users_collection.insert_one(new_user)
    return {"message": "User created successfully"}
"""

# Login
@router.post("/login")
async def login(user: User):
    existing_user = await users_collection.find_one({"username": user.username})
    if not existing_user or not verify_password(user.password, existing_user["password"]):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = create_access_token(data={"sub": user.username})
    return {"access_token": token, "token_type": "bearer", "username": user.username}

# to get the current user profile
@router.get("/me")
async def me(user=Depends(get_current_user)):
    return {
        "username": user.get("username"),
        "email": user.get("email"),
        "profile_pic": user.get("profile_pic"),
        "background_pic": user.get("background_pic"),
        "favorites_count": len(user.get("favorites", [])),
        "library_count": len(user.get("library", []))
    }

# update username if needed 
@router.patch("/me")
async def update_profile(payload: ProfileUpdate, user=Depends(get_current_user)):
    update = {}
    if payload.username:
        update["username"] = payload.username
    if not update:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Nothing to update")
    await users_collection.update_one({"email": user["email"]}, {"$set": update})
    return {"message": "Profile updated"}

# upload pfp/background
@router.post("/me/upload")
async def upload_image(kind: str = Form(...), file: UploadFile = File(...), user=Depends(get_current_user)):
    if kind not in ("profile", "background"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid kind")
    ext = os.path.splitext(file.filename)[1] or ".png"
    filename = f"{user['email'].replace('@','_at_')}_{kind}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    async with aiofiles.open(filepath, 'wb') as out_file:
        content = await file.read()
        await out_file.write(content)

    # update user
    field = "profile_pic" if kind == "profile" else "background_pic"
    await users_collection.update_one({"email": user["email"]}, {"$set": {field: filepath}})
    return {"message": f"{kind} image uploaded", "path": filepath}

# uploaded images
@router.get("/image/{filename}")
async def serve_image(filename: str):
    path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(path)

# favorites library including add, remove, list
@router.post("/favorites")
async def add_favorite(item: FavoriteItem, user=Depends(get_current_user)):
    await users_collection.update_one({"email": user["email"]}, {"$addToSet": {"favorites": item.dict()}})
    return {"message": "Added to favorites"}

@router.delete("/favorites/{recipe_id}")
async def remove_favorite(recipe_id: str, user=Depends(get_current_user)):
    await users_collection.update_one({"email": user["email"]}, {"$pull": {"favorites": {"recipe_id": recipe_id}}})
    return {"message": "Removed from favorites"}

@router.get("/favorites")
async def list_favorites(user=Depends(get_current_user)):
    user_doc = await users_collection.find_one({"email": user["email"]}, {"favorites": 1, "_id": 0})
    return user_doc.get("favorites", [])

# recently viewed library
@router.post("/library")
async def add_library(item: LibraryItem, user=Depends(get_current_user)):
    entry = item.dict()
    entry["viewed_at"] = entry.get("viewed_at") or datetime.utcnow().isoformat()
    # push to start of list
    # limiting up to 50
    await users_collection.update_one({"email": user["email"]}, {"$push": {"library": {"$each": [entry], "$position": 0}}})
    await users_collection.update_one({"email": user["email"]}, {"$push": {"library": {"$each": [], "$slice": 50}}})
    return {"message": "Added to library"}

@router.get("/library")
async def get_library(user=Depends(get_current_user)):
    user_doc = await users_collection.find_one({"email": user["email"]}, {"library": 1, "_id": 0})
    return user_doc.get("library", [])

# help
@router.get("/help")
async def help_info():
    return {
        "how_to_use": "Enter ingredients -> get recipe suggestions. Use profile to save favorites and view history.",
        "contact": " "
    }

# Logout
@router.post("/logout")
async def logout():
    return {"message": "Account deleted"}