/**
 * Ingredient Validation Utility
 * Validates that user input contains only valid food ingredients
 * Filters out non-food items like tables, phones, erasers, etc.
 */

// Comprehensive food ingredient database
const VALID_INGREDIENTS = new Set([
  // Proteins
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

  // Vegetables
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

  // Fruits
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

  // Dairy
  "milk", "cream", "butter", "cheese", "yogurt", "yoghurt",
  "cheddar", "mozzarella", "parmesan", "feta", "gouda", "brie",
  "ricotta", "cottage cheese", "cream cheese", "goat cheese",
  "sour cream", "heavy cream", "whipping cream", "half and half",
  "buttermilk", "condensed milk", "evaporated milk",
  "ghee", "margarine", "ice cream",

  // Grains and Carbs
  "rice", "white rice", "brown rice", "basmati", "jasmine rice",
  "pasta", "spaghetti", "penne", "fettuccine", "linguine", "macaroni",
  "noodles", "ramen", "udon", "soba", "rice noodles", "egg noodles",
  "bread", "flour", "wheat", "oats", "oatmeal", "barley", "quinoa",
  "couscous", "bulgur", "farro", "millet", "polenta", "cornmeal",
  "tortilla", "tortillas", "wrap", "pita", "naan", "flatbread",
  "bagel", "croissant", "baguette", "sourdough", "ciabatta",
  "cereal", "granola", "crackers", "breadcrumbs",

  // Legumes and Beans
  "beans", "black beans", "kidney beans", "pinto beans", "navy beans",
  "chickpeas", "garbanzo beans", "lentils", "red lentils", "green lentils",
  "split peas", "black eyed peas", "edamame", "soybeans",
  "hummus", "bean sprouts", "mung beans", "cannellini beans",

  // Nuts and Seeds
  "almond", "almonds", "walnut", "walnuts", "cashew", "cashews",
  "peanut", "peanuts", "pecan", "pecans", "pistachio", "pistachios",
  "hazelnut", "hazelnuts", "macadamia", "pine nuts", "chestnut",
  "sunflower seeds", "pumpkin seeds", "sesame seeds", "chia seeds",
  "flax seeds", "flaxseed", "hemp seeds", "poppy seeds",
  "peanut butter", "almond butter", "tahini",

  // Herbs and Spices
  "salt", "pepper", "black pepper", "white pepper",
  "basil", "oregano", "thyme", "rosemary", "sage", "parsley",
  "cilantro", "coriander", "mint", "dill", "tarragon", "chervil",
  "bay leaf", "bay leaves", "marjoram", "lavender",
  "cumin", "paprika", "turmeric", "curry", "curry powder",
  "cinnamon", "nutmeg", "cloves", "allspice", "cardamom",
  "garlic powder", "onion powder", "cayenne",
  "chili powder", "red pepper flakes", "chipotle", "ancho",
  "saffron", "vanilla", "vanilla extract", "cocoa", "cocoa powder",
  "mustard", "mustard seeds", "fennel seeds", "caraway seeds",
  "star anise", "szechuan pepper", "five spice", "garam masala",

  // Condiments and Sauces
  "soy sauce", "fish sauce", "oyster sauce", "hoisin sauce",
  "ketchup", "mayonnaise", "mayo", "dijon mustard",
  "hot sauce", "sriracha", "tabasco", "worcestershire sauce",
  "vinegar", "balsamic vinegar", "rice vinegar", "apple cider vinegar",
  "olive oil", "vegetable oil", "canola oil", "sesame oil", "coconut oil",
  "honey", "maple syrup", "agave", "molasses",
  "sugar", "brown sugar", "powdered sugar", "cane sugar",
  "tomato sauce", "marinara", "salsa", "pesto", "alfredo",
  "bbq sauce", "teriyaki sauce", "sweet chili sauce",
  "ranch", "caesar dressing", "italian dressing", "balsamic dressing",

  // Baking Ingredients
  "all purpose flour", "bread flour", "cake flour", "whole wheat flour",
  "baking powder", "baking soda", "yeast", "active dry yeast",
  "confectioners sugar", "chocolate", "chocolate chips",
  "cornstarch", "gelatin", "pectin", "shortening", "lard", "cream of tartar",

  // Beverages (cooking ingredients)
  "wine", "red wine", "white wine", "beer", "sake", "mirin",
  "brandy", "rum", "whiskey", "vodka", "sherry", "port",
  "coffee", "espresso", "tea", "green tea",
  "juice", "orange juice", "lemon juice", "lime juice", "apple juice",
  "stock", "broth", "chicken stock", "beef stock", "vegetable stock",
  "coconut milk", "almond milk", "oat milk", "soy milk",
]);

// Blacklist of common non-food items
const NON_FOOD_BLACKLIST = new Set([
  // Household items
  "table", "chair", "desk", "couch", "sofa", "bed", "lamp", "light",
  "door", "window", "wall", "floor", "ceiling", "shelf", "cabinet",
  "drawer", "curtain", "rug", "carpet", "pillow", "blanket",

  // Electronics
  "phone", "smartphone", "iphone", "android", "tablet", "ipad",
  "computer", "laptop", "keyboard", "mouse", "monitor", "screen",
  "tv", "television", "remote", "camera", "speaker", "headphones",
  "charger", "cable", "wire", "cord", "adapter", "battery",

  // Office supplies
  "eraser", "pencil", "pen", "marker", "highlighter", "crayon",
  "paper", "notebook", "book", "magazine", "newspaper",
  "stapler", "scissors", "tape", "glue", "ruler", "calculator",
  "folder", "binder", "envelope", "stamp", "clip", "paperclip",

  // Kitchen non-food
  "plate", "bowl", "cup", "glass", "mug", "utensil", "fork", "spoon",
  "knife", "chopsticks", "napkin", "towel", "sponge", "soap",
  "pan", "pot", "lid", "container", "tupperware", "box", "bag",
  "bottle", "jar", "can", "wrapper", "package", "label",
  "refrigerator", "fridge", "freezer", "microwave", "oven", "stove",
  "toaster", "blender", "mixer", "dishwasher", "sink",

  // Personal items
  "wallet", "purse", "backpack", "key", "keys", "ring",
  "watch", "glasses", "sunglasses", "hat", "cap", "shoe", "shoes",
  "sock", "socks", "shirt", "pants", "jacket", "coat",

  // Toys and misc
  "toy", "ball", "doll", "game", "puzzle", "card", "dice",
  "plant", "flower", "pot", "vase", "picture", "frame", "mirror",
  "clock", "calendar", "sign", "poster", "decoration",

  // People/animals
  "person", "people", "hand", "finger", "face", "arm", "leg",
  "dog", "cat", "pet", "animal", "bird",

  // Generic non-descriptive
  "object", "thing", "item", "stuff", "material", "unknown",
  "other", "misc", "miscellaneous", "background", "foreground",
]);

/**
 * Clean and normalize an ingredient string
 */
function cleanIngredient(ingredient) {
  if (!ingredient) return '';
  
  let cleaned = ingredient.toLowerCase().trim();
  
  // Remove common prefixes
  const prefixes = [
    'fresh ', 'dried ', 'frozen ', 'canned ', 'raw ', 'cooked ',
    'sliced ', 'diced ', 'chopped ', 'minced ', 'whole ', 'organic '
  ];
  
  for (const prefix of prefixes) {
    if (cleaned.startsWith(prefix)) {
      cleaned = cleaned.substring(prefix.length);
    }
  }
  
  return cleaned;
}

/**
 * Calculate similarity between two strings (for typo detection)
 */
function similarity(s1, s2) {
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 1.0;
  
  const editDistance = (str1, str2) => {
    const matrix = Array(str2.length + 1).fill(null).map(() => 
      Array(str1.length + 1).fill(null)
    );
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + indicator
        );
      }
    }
    return matrix[str2.length][str1.length];
  };
  
  return (longer.length - editDistance(longer, shorter)) / longer.length;
}

/**
 * Find a close match in valid ingredients
 */
function findCloseMatch(ingredient, threshold = 0.8) {
  let bestMatch = null;
  let bestScore = 0;
  
  for (const valid of VALID_INGREDIENTS) {
    const score = similarity(ingredient, valid);
    if (score > bestScore && score >= threshold) {
      bestScore = score;
      bestMatch = valid;
    }
  }
  
  return bestMatch;
}

/**
 * Check if a string looks like it could be food (heuristic)
 */
function looksLikeFood(text) {
  // Very short or very long strings are suspicious
  if (text.length < 2 || text.length > 50) return false;
  
  // Numbers only
  if (/^\d+$/.test(text)) return false;
  
  // Special characters
  if (/[@#$%^&*()+=\[\]{}|\\<>~`]/.test(text)) return false;
  
  // Allow text with letters, spaces, hyphens, and apostrophes
  return /^[a-zA-Z\s\-']+$/.test(text);
}

/**
 * Validate a single ingredient
 * @param {string} ingredient - The ingredient to validate
 * @returns {Object} - { isValid: boolean, reason: string, suggestion?: string }
 */
export function validateIngredient(ingredient) {
  if (!ingredient || typeof ingredient !== 'string') {
    return { isValid: false, reason: 'Empty or invalid ingredient' };
  }
  
  const cleaned = cleanIngredient(ingredient);
  
  if (!cleaned) {
    return { isValid: false, reason: 'Empty ingredient after cleaning' };
  }
  
  // Check blacklist first
  if (NON_FOOD_BLACKLIST.has(cleaned)) {
    return { 
      isValid: false, 
      reason: `"${ingredient}" is not a food item` 
    };
  }
  
  // Check for partial blacklist matches
  for (const blacklisted of NON_FOOD_BLACKLIST) {
    if (cleaned.includes(blacklisted) || blacklisted.includes(cleaned)) {
      return { 
        isValid: false, 
        reason: `"${ingredient}" appears to be a non-food item` 
      };
    }
  }
  
  // Check if it's in valid ingredients
  if (VALID_INGREDIENTS.has(cleaned)) {
    return { isValid: true, reason: 'Valid ingredient' };
  }
  
  // Check for close matches (typos)
  const closeMatch = findCloseMatch(cleaned);
  if (closeMatch) {
    return { 
      isValid: true, 
      reason: `Valid ingredient (similar to "${closeMatch}")`,
      suggestion: closeMatch
    };
  }
  
  // Check if it contains any valid ingredient as substring
  for (const valid of VALID_INGREDIENTS) {
    if (cleaned.includes(valid) || valid.includes(cleaned)) {
      return { 
        isValid: true, 
        reason: `Valid ingredient (related to "${valid}")` 
      };
    }
  }
  
  // Heuristic check
  if (looksLikeFood(cleaned)) {
    return { 
      isValid: true, 
      reason: 'Possibly valid ingredient' 
    };
  }
  
  return { 
    isValid: false, 
    reason: `"${ingredient}" does not appear to be a food ingredient` 
  };
}

/**
 * Validate multiple ingredients
 * @param {string[]} ingredients - Array of ingredients to validate
 * @returns {Object} - { valid: string[], invalid: Array<{ingredient, reason}>, suggestions: Object }
 */
export function validateIngredients(ingredients) {
  const valid = [];
  const invalid = [];
  const suggestions = {};
  
  for (const ing of ingredients) {
    const result = validateIngredient(ing);
    
    if (result.isValid) {
      const cleaned = cleanIngredient(ing);
      if (cleaned && !valid.includes(cleaned)) {
        valid.push(cleaned);
      }
    } else {
      invalid.push({
        ingredient: ing,
        reason: result.reason
      });
      
      // Try to find a suggestion
      const suggestion = findCloseMatch(cleanIngredient(ing), 0.6);
      if (suggestion) {
        suggestions[ing] = suggestion;
      }
    }
  }
  
  return {
    valid,
    invalid,
    suggestions,
    totalInput: ingredients.length,
    totalValid: valid.length,
    totalInvalid: invalid.length
  };
}

/**
 * Parse ingredients string (comma-separated) and validate
 * @param {string} ingredientsString - Comma-separated ingredients
 * @returns {Object} - Validation results
 */
export function parseAndValidateIngredients(ingredientsString) {
  if (!ingredientsString || typeof ingredientsString !== 'string') {
    return {
      valid: [],
      invalid: [],
      suggestions: {},
      totalInput: 0,
      totalValid: 0,
      totalInvalid: 0
    };
  }
  
  const ingredients = ingredientsString
    .split(',')
    .map(i => i.trim())
    .filter(Boolean);
  
  return validateIngredients(ingredients);
}

/**
 * Get validation error message for display
 * @param {Object} validationResult - Result from validateIngredients
 * @returns {string|null} - Error message or null if all valid
 */
export function getValidationErrorMessage(validationResult) {
  if (!validationResult.invalid || validationResult.invalid.length === 0) {
    return null;
  }
  
  const invalidItems = validationResult.invalid.map(i => i.ingredient);
  
  if (invalidItems.length === 1) {
    return `"${invalidItems[0]}" is not a valid food ingredient`;
  }
  
  if (invalidItems.length <= 3) {
    return `Invalid ingredients: ${invalidItems.join(', ')}`;
  }
  
  return `${invalidItems.length} invalid ingredients found: ${invalidItems.slice(0, 3).join(', ')}...`;
}

export default {
  validateIngredient,
  validateIngredients,
  parseAndValidateIngredients,
  getValidationErrorMessage
};