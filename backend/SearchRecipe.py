import os
import requests
from fastapi import APIRouter, Query, HTTPException, Body
from typing import List, Optional
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()
API_KEY = os.getenv("SPOONACULAR_API_KEY")
BASE_URL = "https://api.spoonacular.com"

# ---------------------------
# Pydantic model for POST request
# ---------------------------

class RecipeRequest(BaseModel):
    ingredients: str
    filters: list = []

# ---------------------------
# OPTIMIZED: Fast initial search with images
# ---------------------------

@router.post("/generate_recipes")
def generate_recipes(req: RecipeRequest = Body(...)):
    """Fast recipe search - returns basic info with images immediately"""
    if not API_KEY:
        raise HTTPException(status_code=500, detail="Spoonacular API key not configured")
    
    ingredient_list = [i.strip() for i in req.ingredients.split(",") if i.strip()]
    if not ingredient_list:
        raise HTTPException(status_code=400, detail="At least one valid ingredient is required")
    
    url = f"{BASE_URL}/recipes/findByIngredients"
    params = {
        "ingredients": ",".join(ingredient_list),
        "number": 6,
        "ranking": 1,
        "ignorePantry": "true",
        "apiKey": API_KEY
    }
    
    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        recipes_data = response.json()
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=500, detail=f"Spoonacular request failed: {str(e)}")
    
    # Return basic info immediately (includes images!)
    basic_recipes = []
    for recipe in recipes_data:
        basic_recipes.append({
            "id": recipe["id"],
            "title": recipe["title"],
            "image": recipe.get("image", ""),
            "usedIngredientCount": recipe.get("usedIngredientCount", 0),
            "missedIngredientCount": recipe.get("missedIngredientCount", 0),
            # Basic info only - no detailed data yet
            "summary": "",
            "readyInMinutes": 0,
            "servings": 0,
            "instructions": ""
        })
    
    return {"count": len(basic_recipes), "recipes": basic_recipes}


# ---------------------------
# NEW: Get detailed recipe info by ID
# ---------------------------

@router.get("/recipe_details/{recipe_id}")
def get_recipe_details_fast(recipe_id: int):
    """Fetch detailed information for a single recipe"""
    if not API_KEY:
        raise HTTPException(status_code=500, detail="Spoonacular API key not configured")
    
    try:
        info_url = f"{BASE_URL}/recipes/{recipe_id}/information"
        info_resp = requests.get(info_url, params={"apiKey": API_KEY}, timeout=10)
        info_resp.raise_for_status()
        info = info_resp.json()
        
        return {
            "id": info["id"],
            "title": info["title"],
            "image": info.get("image", ""),
            "summary": info.get("summary", ""),
            "readyInMinutes": info.get("readyInMinutes", 0),
            "servings": info.get("servings", 0),
            "instructions": info.get("instructions", "No instructions available"),
            "extendedIngredients": [
                {
                    "name": ing.get("name", ""),
                    "amount": ing.get("amount", 0),
                    "unit": ing.get("unit", ""),
                    "original": ing.get("original", "")
                }
                for ing in info.get("extendedIngredients", [])
            ]
        }
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch recipe details: {str(e)}")


# ---------------------------
# Get recipes by ingredients (original endpoint)
# ---------------------------

@router.get("/recipes")
def get_recipes(
    ingredients: str = Query(..., description="Comma separated ingredients e.g. tomato,cheese"),
    number: int = Query(5, ge=1, le=20, description="Number of recipes to return (1-20)"),
    ranking: int = Query(1, ge=1, le=2, description="Recipe ranking (1=maximize used ingredients, 2=minimize missing ingredients)"),
    ignore_pantry: bool = Query(True, description="Ignore typical pantry items")
):
    if not API_KEY:
        raise HTTPException(status_code=500, detail="Spoonacular API key not configured")
    
    ingredient_list = [ingredient.strip() for ingredient in ingredients.split(",") if ingredient.strip()]
    if not ingredient_list:
        raise HTTPException(status_code=400, detail="At least one valid ingredient is required")
    
    url = f"{BASE_URL}/recipes/findByIngredients"
    params = {
        "ingredients": ",".join(ingredient_list),
        "number": number,
        "ranking": ranking,
        "ignorePantry": str(ignore_pantry).lower(),
        "apiKey": API_KEY
    }
    
    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=500, detail=f"Spoonacular API request failed: {str(e)}")
    
    recipe_data = response.json()
    full_recipes = []
    
    for recipe in recipe_data:
        recipe_id = recipe["id"]
        try:
            info_url = f"{BASE_URL}/recipes/{recipe_id}/information"
            info_response = requests.get(info_url, params={"apiKey": API_KEY}, timeout=10)
            info_response.raise_for_status()
            info = info_response.json()
            
            full_recipe = {
                "id": info["id"],
                "title": info["title"],
                "image": info.get("image", ""),
                "summary": info.get("summary", ""),
                "readyInMinutes": info.get("readyInMinutes", 0),
                "servings": info.get("servings", 0),
                "instructions": info.get("instructions", "No instructions available"),
                "extendedIngredients": [
                    {"name": ing.get("name", ""), "amount": ing.get("amount", 0), "unit": ing.get("unit", "")}
                    for ing in info.get("extendedIngredients", [])
                ],
                "missedIngredients": [
                    {"name": ing.get("name", ""), "amount": ing.get("amount", 0), "unit": ing.get("unit", "")}
                    for ing in recipe.get("missedIngredients", [])
                ],
                "usedIngredients": [
                    {"name": ing.get("name", ""), "amount": ing.get("amount", 0), "unit": ing.get("unit", "")}
                    for ing in recipe.get("usedIngredients", [])
                ]
            }
            full_recipes.append(full_recipe)
        except requests.exceptions.RequestException:
            continue
    
    if not full_recipes:
        raise HTTPException(status_code=404, detail="No recipes found with the given ingredients")
    
    return {"count": len(full_recipes), "ingredients_searched": ingredient_list, "recipes": full_recipes}

# ---------------------------
# Get recipe details by ID
# ---------------------------

@router.get("/recipes/{recipe_id}")
def get_recipe_details(recipe_id: int):
    if not API_KEY:
        raise HTTPException(status_code=500, detail="Spoonacular API key not configured")
    
    try:
        url = f"{BASE_URL}/recipes/{recipe_id}/information"
        response = requests.get(url, params={"apiKey": API_KEY}, timeout=10)
        response.raise_for_status()
        recipe_info = response.json()
        
        return {
            "id": recipe_info["id"],
            "title": recipe_info["title"],
            "image": recipe_info.get("image", ""),
            "summary": recipe_info.get("summary", ""),
            "readyInMinutes": recipe_info.get("readyInMinutes", 0),
            "servings": recipe_info.get("servings", 0),
            "instructions": recipe_info.get("instructions", "No instructions available"),
            "extendedIngredients": [
                {
                    "name": ing.get("name", ""),
                    "amount": ing.get("amount", 0),
                    "unit": ing.get("unit", ""),
                    "original": ing.get("original", "")
                }
                for ing in recipe_info.get("extendedIngredients", [])
            ],
            "diets": recipe_info.get("diets", []),
            "cuisines": recipe_info.get("cuisines", []),
            "dishTypes": recipe_info.get("dishTypes", [])
        }
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch recipe details: {str(e)}")