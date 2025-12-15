"""
Ingredient Validation Service
Validates that user-provided ingredients are actual food items
Filters out non-food objects like tables, phones, erasers, etc.
"""

import re
import logging
from typing import List, Dict, Tuple, Set
from difflib import SequenceMatcher

logger = logging.getLogger(__name__)


class IngredientValidator:
    """Service for validating and filtering food ingredients"""
    
    def __init__(self):
        """Initialize with comprehensive food database"""
        self._build_food_database()
        self._build_non_food_blacklist()
        logger.info("✅ Ingredient Validator initialized")
    
    def _build_food_database(self):
        """Build comprehensive database of valid food ingredients"""
        
        # Proteins
        self.proteins = {
            "chicken", "beef", "pork", "lamb", "turkey", "duck", "goose", "veal",
            "bacon", "ham", "sausage", "salami", "pepperoni", "prosciutto",
            "fish", "salmon", "tuna", "cod", "tilapia", "trout", "mackerel", "sardines",
            "shrimp", "prawns", "crab", "lobster", "clams", "mussels", "oysters", "scallops",
            "squid", "calamari", "octopus", "anchovies",
            "eggs", "egg", "tofu", "tempeh", "seitan",
            "ground beef", "ground turkey", "ground pork", "ground chicken",
            "chicken breast", "chicken thigh", "chicken wings", "chicken legs",
            "steak", "ribeye", "sirloin", "tenderloin", "brisket",
            "pork chops", "pork belly", "pork loin", "ribs",
        }
        
        # Vegetables
        self.vegetables = {
            "tomato", "tomatoes", "onion", "onions", "garlic", "ginger",
            "potato", "potatoes", "sweet potato", "sweet potatoes", "yam", "yams",
            "carrot", "carrots", "celery", "broccoli", "cauliflower",
            "spinach", "kale", "lettuce", "arugula", "cabbage", "bok choy",
            "pepper", "peppers", "bell pepper", "bell peppers", "jalapeno", "chili",
            "cucumber", "zucchini", "squash", "eggplant", "aubergine",
            "mushroom", "mushrooms", "shiitake", "portobello", "cremini",
            "corn", "peas", "green beans", "string beans", "asparagus",
            "artichoke", "brussels sprouts", "leek", "leeks", "shallot", "shallots",
            "radish", "radishes", "turnip", "beet", "beets", "beetroot",
            "pumpkin", "butternut squash", "acorn squash", "spaghetti squash",
            "green onion", "green onions", "scallions", "chives",
            "fennel", "okra", "watercress", "endive", "radicchio",
        }
        
        # Fruits
        self.fruits = {
            "apple", "apples", "banana", "bananas", "orange", "oranges",
            "lemon", "lemons", "lime", "limes", "grapefruit",
            "strawberry", "strawberries", "blueberry", "blueberries",
            "raspberry", "raspberries", "blackberry", "blackberries",
            "grape", "grapes", "cherry", "cherries", "plum", "plums",
            "peach", "peaches", "nectarine", "apricot", "apricots",
            "mango", "mangoes", "papaya", "pineapple", "coconut",
            "watermelon", "cantaloupe", "honeydew", "melon",
            "kiwi", "pomegranate", "fig", "figs", "date", "dates",
            "avocado", "avocados", "passion fruit", "dragon fruit",
            "pear", "pears", "persimmon", "guava", "lychee",
            "cranberry", "cranberries", "raisin", "raisins",
        }
        
        # Dairy
        self.dairy = {
            "milk", "cream", "butter", "cheese", "yogurt", "yoghurt",
            "cheddar", "mozzarella", "parmesan", "feta", "gouda", "brie",
            "ricotta", "cottage cheese", "cream cheese", "goat cheese",
            "sour cream", "heavy cream", "whipping cream", "half and half",
            "buttermilk", "condensed milk", "evaporated milk",
            "ghee", "margarine", "ice cream",
        }
        
        # Grains and Carbs
        self.grains = {
            "rice", "white rice", "brown rice", "basmati", "jasmine rice",
            "pasta", "spaghetti", "penne", "fettuccine", "linguine", "macaroni",
            "noodles", "ramen", "udon", "soba", "rice noodles", "egg noodles",
            "bread", "flour", "wheat", "oats", "oatmeal", "barley", "quinoa",
            "couscous", "bulgur", "farro", "millet", "polenta", "cornmeal",
            "tortilla", "tortillas", "wrap", "pita", "naan", "flatbread",
            "bagel", "croissant", "baguette", "sourdough", "ciabatta",
            "cereal", "granola", "crackers", "breadcrumbs",
        }
        
        # Legumes and Beans
        self.legumes = {
            "beans", "black beans", "kidney beans", "pinto beans", "navy beans",
            "chickpeas", "garbanzo beans", "lentils", "red lentils", "green lentils",
            "split peas", "black eyed peas", "edamame", "soybeans",
            "hummus", "bean sprouts", "mung beans", "cannellini beans",
        }
        
        # Nuts and Seeds
        self.nuts_seeds = {
            "almond", "almonds", "walnut", "walnuts", "cashew", "cashews",
            "peanut", "peanuts", "pecan", "pecans", "pistachio", "pistachios",
            "hazelnut", "hazelnuts", "macadamia", "pine nuts", "chestnut",
            "sunflower seeds", "pumpkin seeds", "sesame seeds", "chia seeds",
            "flax seeds", "flaxseed", "hemp seeds", "poppy seeds",
            "peanut butter", "almond butter", "tahini",
        }
        
        # Herbs and Spices
        self.herbs_spices = {
            "salt", "pepper", "black pepper", "white pepper",
            "basil", "oregano", "thyme", "rosemary", "sage", "parsley",
            "cilantro", "coriander", "mint", "dill", "tarragon", "chervil",
            "bay leaf", "bay leaves", "marjoram", "lavender",
            "cumin", "paprika", "turmeric", "curry", "curry powder",
            "cinnamon", "nutmeg", "cloves", "allspice", "cardamom",
            "ginger", "garlic powder", "onion powder", "cayenne",
            "chili powder", "red pepper flakes", "chipotle", "ancho",
            "saffron", "vanilla", "vanilla extract", "cocoa", "cocoa powder",
            "mustard", "mustard seeds", "fennel seeds", "caraway seeds",
            "star anise", "szechuan pepper", "five spice", "garam masala",
        }
        
        # Condiments and Sauces
        self.condiments = {
            "soy sauce", "fish sauce", "oyster sauce", "hoisin sauce",
            "ketchup", "mayonnaise", "mayo", "mustard", "dijon mustard",
            "hot sauce", "sriracha", "tabasco", "worcestershire sauce",
            "vinegar", "balsamic vinegar", "rice vinegar", "apple cider vinegar",
            "olive oil", "vegetable oil", "canola oil", "sesame oil", "coconut oil",
            "honey", "maple syrup", "agave", "molasses",
            "sugar", "brown sugar", "powdered sugar", "cane sugar",
            "tomato sauce", "marinara", "salsa", "pesto", "alfredo",
            "bbq sauce", "teriyaki sauce", "sweet chili sauce",
            "ranch", "caesar dressing", "italian dressing", "balsamic dressing",
        }
        
        # Baking Ingredients
        self.baking = {
            "flour", "all purpose flour", "bread flour", "cake flour", "whole wheat flour",
            "baking powder", "baking soda", "yeast", "active dry yeast",
            "sugar", "brown sugar", "powdered sugar", "confectioners sugar",
            "vanilla extract", "almond extract", "chocolate", "chocolate chips",
            "cocoa powder", "cornstarch", "gelatin", "pectin",
            "shortening", "lard", "cream of tartar",
        }
        
        # Beverages (that can be cooking ingredients)
        self.beverages = {
            "wine", "red wine", "white wine", "beer", "sake", "mirin",
            "brandy", "rum", "whiskey", "vodka", "sherry", "port",
            "coffee", "espresso", "tea", "green tea",
            "juice", "orange juice", "lemon juice", "lime juice", "apple juice",
            "stock", "broth", "chicken stock", "beef stock", "vegetable stock",
            "coconut milk", "almond milk", "oat milk", "soy milk",
        }
        
        # Combine all into master set
        self.valid_ingredients: Set[str] = set()
        for category in [
            self.proteins, self.vegetables, self.fruits, self.dairy,
            self.grains, self.legumes, self.nuts_seeds, self.herbs_spices,
            self.condiments, self.baking, self.beverages
        ]:
            self.valid_ingredients.update(category)
        
        logger.info(f"📦 Loaded {len(self.valid_ingredients)} valid ingredients")
    
    def _build_non_food_blacklist(self):
        """Build blacklist of common non-food items that might be detected"""
        self.non_food_blacklist = {
            # Household items
            "table", "chair", "desk", "couch", "sofa", "bed", "lamp", "light",
            "door", "window", "wall", "floor", "ceiling", "shelf", "cabinet",
            "drawer", "curtain", "rug", "carpet", "pillow", "blanket",
            
            # Electronics
            "phone", "smartphone", "iphone", "android", "tablet", "ipad",
            "computer", "laptop", "keyboard", "mouse", "monitor", "screen",
            "tv", "television", "remote", "camera", "speaker", "headphones",
            "charger", "cable", "wire", "cord", "adapter", "battery",
            
            # Office supplies
            "eraser", "pencil", "pen", "marker", "highlighter", "crayon",
            "paper", "notebook", "book", "magazine", "newspaper",
            "stapler", "scissors", "tape", "glue", "ruler", "calculator",
            "folder", "binder", "envelope", "stamp", "clip", "paperclip",
            
            # Kitchen non-food
            "plate", "bowl", "cup", "glass", "mug", "utensil", "fork", "spoon",
            "knife", "chopsticks", "napkin", "towel", "sponge", "soap",
            "pan", "pot", "lid", "container", "tupperware", "box", "bag",
            "bottle", "jar", "can", "wrapper", "package", "label",
            "refrigerator", "fridge", "freezer", "microwave", "oven", "stove",
            "toaster", "blender", "mixer", "dishwasher", "sink",
            
            # Personal items
            "wallet", "purse", "bag", "backpack", "key", "keys", "ring",
            "watch", "glasses", "sunglasses", "hat", "cap", "shoe", "shoes",
            "sock", "socks", "shirt", "pants", "jacket", "coat",
            
            # Toys and misc
            "toy", "ball", "doll", "game", "puzzle", "card", "dice",
            "plant", "flower", "pot", "vase", "picture", "frame", "mirror",
            "clock", "calendar", "sign", "poster", "decoration",
            
            # People/animals
            "person", "people", "hand", "finger", "face", "arm", "leg",
            "dog", "cat", "pet", "animal", "bird",
            
            # Generic non-descriptive
            "object", "thing", "item", "stuff", "material", "unknown",
            "other", "misc", "miscellaneous", "background", "foreground",
        }
        
        logger.info(f"🚫 Loaded {len(self.non_food_blacklist)} blacklisted non-food items")
    
    def is_valid_ingredient(self, ingredient: str) -> Tuple[bool, str]:
        """
        Check if a string is a valid food ingredient
        
        Args:
            ingredient: String to validate
            
        Returns:
            Tuple of (is_valid, reason)
        """
        if not ingredient:
            return False, "Empty ingredient"
        
        # Clean and normalize
        cleaned = ingredient.lower().strip()
        
        # Remove common prefixes
        for prefix in ["fresh ", "dried ", "frozen ", "canned ", "raw ", "cooked ", 
                       "sliced ", "diced ", "chopped ", "minced ", "whole ", "organic "]:
            if cleaned.startswith(prefix):
                cleaned = cleaned[len(prefix):]
        
        # Check blacklist first
        if cleaned in self.non_food_blacklist:
            return False, f"'{ingredient}' is not a food item"
        
        # Check for partial blacklist matches
        for blacklisted in self.non_food_blacklist:
            if blacklisted in cleaned or cleaned in blacklisted:
                return False, f"'{ingredient}' appears to be a non-food item"
        
        # Check if it's in our valid ingredients
        if cleaned in self.valid_ingredients:
            return True, "Valid ingredient"
        
        # Check for close matches (typos)
        close_match = self._find_close_match(cleaned)
        if close_match:
            return True, f"Valid ingredient (similar to '{close_match}')"
        
        # Check if it contains any valid ingredient as substring
        for valid in self.valid_ingredients:
            if valid in cleaned or cleaned in valid:
                return True, f"Valid ingredient (related to '{valid}')"
        
        # If we can't verify, be lenient but flag it
        # This allows for ingredients we might not have in our database
        # but filters obvious non-food items
        if self._looks_like_food(cleaned):
            return True, "Possibly valid ingredient"
        
        return False, f"'{ingredient}' does not appear to be a food ingredient"
    
    def _find_close_match(self, ingredient: str, threshold: float = 0.85) -> str:
        """Find a close match in valid ingredients for typo correction"""
        best_match = None
        best_ratio = 0
        
        for valid in self.valid_ingredients:
            ratio = SequenceMatcher(None, ingredient, valid).ratio()
            if ratio > best_ratio and ratio >= threshold:
                best_ratio = ratio
                best_match = valid
        
        return best_match
    
    def _looks_like_food(self, text: str) -> bool:
        """
        Heuristic check if text looks like it could be food
        Returns True for ambiguous cases to avoid false negatives
        """
        # Very short or very long strings are suspicious
        if len(text) < 2 or len(text) > 50:
            return False
        
        # Check for numbers only
        if text.isdigit():
            return False
        
        # Check for special characters (food names don't usually have these)
        if re.search(r'[@#$%^&*()+=\[\]{}|\\<>~`]', text):
            return False
        
        # Allow text with letters, spaces, hyphens, and apostrophes
        if re.match(r"^[a-zA-Z\s\-']+$", text):
            return True
        
        return False
    
    def validate_ingredients(self, ingredients: List[str]) -> Dict:
        """
        Validate a list of ingredients
        
        Args:
            ingredients: List of ingredient strings
            
        Returns:
            Dictionary with valid ingredients, invalid ingredients, and suggestions
        """
        valid = []
        invalid = []
        suggestions = {}
        
        for ing in ingredients:
            is_valid, reason = self.is_valid_ingredient(ing)
            
            if is_valid:
                # Clean the ingredient name
                cleaned = ing.lower().strip()
                valid.append(cleaned)
            else:
                invalid.append({
                    "ingredient": ing,
                    "reason": reason
                })
                
                # Try to find a suggestion
                cleaned = ing.lower().strip()
                suggestion = self._find_close_match(cleaned, threshold=0.6)
                if suggestion:
                    suggestions[ing] = suggestion
        
        return {
            "valid": list(set(valid)),  # Remove duplicates
            "invalid": invalid,
            "suggestions": suggestions,
            "total_input": len(ingredients),
            "total_valid": len(set(valid)),
            "total_invalid": len(invalid)
        }
    
    def filter_detected_ingredients(
        self, 
        detected: List[Dict], 
        min_confidence: float = 0.3
    ) -> List[Dict]:
        """
        Filter detected ingredients from computer vision
        Removes non-food items and low-confidence detections
        
        Args:
            detected: List of dicts with 'name' and 'confidence' keys
            min_confidence: Minimum confidence threshold
            
        Returns:
            Filtered list of valid food ingredients
        """
        filtered = []
        
        for item in detected:
            name = item.get('name', '')
            confidence = item.get('confidence', 0)
            
            # Skip low confidence
            if confidence < min_confidence:
                logger.debug(f"Skipping '{name}' - low confidence ({confidence:.2f})")
                continue
            
            # Validate as food
            is_valid, reason = self.is_valid_ingredient(name)
            
            if is_valid:
                filtered.append({
                    'name': name,
                    'confidence': confidence
                })
            else:
                logger.info(f"Filtered out non-food: '{name}' ({reason})")
        
        return filtered


# Global instance
ingredient_validator = IngredientValidator()