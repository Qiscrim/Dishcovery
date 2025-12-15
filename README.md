# DishCovery 🍳

**AI-Powered Recipe Discovery and Meal Planning Platform**

DishCovery is a comprehensive web application that leverages artificial intelligence and computer vision to transform how users discover and create recipes. By combining AI recipe generation, computer vision fridge analysis, and database recipe search, DishCovery helps users make the most of their available ingredients while reducing food waste and inspiring culinary creativity.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18.x-blue.svg)](https://reactjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104+-green.svg)](https://fastapi.tiangolo.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen.svg)](https://www.mongodb.com/)

---

## 🌟 Features

### 🤖 AI Recipe Generator with RAG
- **Intelligent Recipe Generation**: Create personalized recipes using Groq's Llama 3.3 70B LLM
- **RAG Implementation**: Retrieval-Augmented Generation with Sentence Transformers for contextually relevant recipes
- **Iterative Refinement**: Conversational feedback system to improve recipes ("make it vegetarian", "reduce cooking time")
- **Customization Options**: Dietary restrictions, cuisine preferences, meal types, and serving sizes
- **AI-Generated Images**: Automatic food photography using Pollinations.ai

### 📸 Computer Vision Fridge Analyzer
- **Ingredient Detection**: Analyze refrigerator photos using Roboflow workflows with Google Gemini
- **Confidence Scoring**: High (90%+), Good (70-89%), Low (<70%) confidence indicators
- **Two-Step Workflow**: Review, edit, add, or remove detected ingredients before recipe generation
- **Multi-Source Generation**: Choose between AI-generated recipes or Spoonacular database search
- **Smart Validation**: Automatic filtering of non-food items (tables, phones, etc.)

### 🔍 Database Recipe Search
- **Spoonacular Integration**: Access thousands of verified recipes from extensive database
- **Ingredient Matching**: Search by available ingredients with match indicators
- **Two-Stage Loading**: Fast initial results with on-demand detailed recipe information
- **Comprehensive Details**: Step-by-step instructions, nutrition facts, and ingredient lists
- **Optimized Performance**: Minimized API calls for better response times

### 🔐 User Authentication & Favorites
- **Secure Authentication**: JWT tokens with Bcrypt password hashing
- **Universal Favorites**: Save recipes from all sources (AI, Fridge, Database)
- **Profile Management**: View favorites, track recipe history, manage account
- **Source Tracking**: Identify recipe origins for proper data retrieval
- **Real-Time Updates**: Optimistic UI with instant feedback

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 16+ and npm
- **Python** 3.9+
- **MongoDB Atlas** account (or local MongoDB)
- **API Keys**:
  - Groq API Key
  - Roboflow API Key
  - Spoonacular API Key

### Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/dishcovery.git
cd dishcovery
```

#### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
```

**Edit `.env` with your credentials:**

```env
# MongoDB
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/
DB_NAME=dishcovery

# API Keys
GROQ_API_KEY=your_groq_api_key
ROBOFLOW_API_KEY=your_roboflow_api_key
SPOONACULAR_API_KEY=your_spoonacular_api_key

# JWT
JWT_SECRET_KEY=your_secret_key_change_in_production

# Roboflow Configuration
ROBOFLOW_API_URL=http://localhost:9001
ROBOFLOW_WORKSPACE=your_workspace
ROBOFLOW_WORKFLOW_ID=your_workflow_id
```

**Start the backend server:**

```bash
python server.py
```

Backend will run on `http://localhost:8000`

#### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env file
cp .env.example .env
```

**Edit `.env`:**

```env
REACT_APP_API_URL=http://localhost:8000/api
```

**Start the development server:**

```bash
npm start
```

Frontend will run on `http://localhost:3000`

---

## 📁 Project Structure

```
dishcovery/
├── backend/
│   ├── utils/
│   │   ├── __init__.py
│   │   ├── auth.py              # Password hashing
│   │   └── token.py             # JWT token management
│   ├── server.py                # FastAPI main application
│   ├── users.py                 # Authentication routes
│   ├── models.py                # Pydantic models
│   ├── database.py              # MongoDB connection
│   ├── embedding_service.py     # RAG implementation
│   ├── recipe_generator_service.py  # AI recipe generation
│   ├── fridge_analyzer_service.py   # Computer vision
│   ├── ingredient_validator.py      # Food item validation
│   ├── SearchRecipe.py          # Spoonacular integration
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Home.js
│   │   │   ├── AIRecipeGenerator.js
│   │   │   ├── FridgeAnalyzer.js
│   │   │   ├── SearchRecipe.js
│   │   │   ├── Login.js
│   │   │   ├── Signup.js
│   │   │   ├── Profile.js
│   │   │   └── FavoriteButton.js
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── utils/
│   │   │   └── ingredientValidator.js
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   ├── package.json
│   └── .env
│
└── README.md
```

---

## 🛠️ Tech Stack

### Frontend
- **React.js 18** - UI framework
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **React Router** - Navigation
- **Lucide React** - Icons
- **Sonner** - Toast notifications

### Backend
- **FastAPI** - Python web framework
- **Motor** - Async MongoDB driver
- **Pydantic** - Data validation
- **Passlib** - Password hashing (Bcrypt)
- **Python-Jose** - JWT tokens
- **Sentence Transformers** - RAG embeddings
- **Pillow** - Image processing

### AI & External Services
- **Groq API** - LLM (Llama 3.3 70B)
- **Roboflow** - Computer vision workflows
- **Spoonacular API** - Recipe database
- **Pollinations.ai** - AI image generation
- **MongoDB Atlas** - Cloud database

---

## 📡 API Endpoints

### Authentication (`/api/auth`)
- `POST /auth/signup` - Register new user
- `POST /auth/login` - Login with credentials
- `GET /auth/me` - Get current user profile
- `GET /auth/favorites` - Get user favorites
- `POST /auth/favorites` - Add recipe to favorites
- `DELETE /auth/favorites/{recipe_id}` - Remove from favorites

### AI Recipe Generation (`/api/recipes`)
- `POST /recipes/generate-ai` - Generate AI recipe
- `POST /recipes/refine-ai` - Refine recipe with feedback
- `GET /recipes/{recipe_id}` - Get recipe by ID

### Fridge Analyzer (`/api/recipes`)
- `POST /recipes/detect-ingredients` - Detect ingredients from photo
- `POST /recipes/generate-from-ingredients` - Generate recipe from confirmed ingredients

### Spoonacular Search (`/api/spoonacular`)
- `POST /spoonacular/generate_recipes` - Search recipes by ingredients
- `GET /spoonacular/recipe_details/{recipe_id}` - Get full recipe details

### Admin & Testing (`/api`)
- `GET /` - API information
- `GET /health` - Health check
- `GET /ai/test` - Test AI services
- `POST /admin/generate-embeddings` - Generate RAG embeddings

**Total Endpoints:** 28 (see full documentation in `/docs`)

---

## 🧪 Testing

### Backend API Testing

Access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Test AI Services

```bash
curl http://localhost:8000/api/ai/test
```

### Manual Testing Workflow

1. **Signup**: Create account at `/signup`
2. **Login**: Authenticate at `/login`
3. **AI Generator**: Navigate to `/ai-generator`
   - Enter ingredients or leave blank
   - Select dietary restrictions
   - Generate and refine recipes
4. **Fridge Analyzer**: Navigate to `/fridge-analyzer`
   - Upload fridge photo
   - Review detected ingredients
   - Generate recipe
5. **Recipe Search**: Navigate to `/search-recipe`
   - Enter ingredients
   - Browse results
   - View full details
6. **Favorites**: Save recipes and view in `/profile`

---

## 🔧 Configuration

### Environment Variables

#### Backend `.env`
```env
# Database
MONGO_URI=mongodb+srv://...
DB_NAME=dishcovery

# API Keys
GROQ_API_KEY=gsk_...
ROBOFLOW_API_KEY=...
SPOONACULAR_API_KEY=...

# Security
JWT_SECRET_KEY=your-secret-key

# Roboflow
ROBOFLOW_API_URL=http://localhost:9001
ROBOFLOW_WORKSPACE=workspace-name
ROBOFLOW_WORKFLOW_ID=workflow-id

# Features
MIN_CONFIDENCE=0.3
MAX_INGREDIENTS=15
ROBOFLOW_USE_CACHE=true
```

#### Frontend `.env`
```env
REACT_APP_API_URL=http://localhost:8000/api
REACT_APP_BACKEND_URL=http://localhost:8000
```

---

## 📊 Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  username: String,
  email: String (unique),
  password: String (hashed),
  favorites: [
    {
      recipe_id: String,
      title: String,
      image_url: String,
      source: String,
      saved_at: ISODate
    }
  ],
  library: [],
  profile_pic: String,
  background_pic: String,
  created_at: ISODate
}
```

### Recipes Collection
```javascript
{
  _id: ObjectId,
  id: String (unique),
  title: String,
  ingredients: [String],
  instructions: [String],
  prep_time: Number,
  cook_time: Number,
  servings: Number,
  nutrition: Object,
  image_url: String,
  source: String,
  created_at: ISODate,
  embedding: [Float], // 384-dim vector for RAG
  embedding_text: String,
  detected_ingredients: [String]
}
```

---

## 🚀 Deployment

### Backend Deployment (Example: AWS EC2)

```bash
# Install dependencies
pip install -r requirements.txt

# Run with Gunicorn
gunicorn server:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Frontend Deployment (Example: Vercel)

```bash
npm run build
# Deploy build folder to hosting service
```

### Environment Variables in Production

- Set all environment variables in hosting platform
- Use strong `JWT_SECRET_KEY`
- Enable HTTPS/SSL
- Configure CORS for production domains
- Set up MongoDB Atlas IP whitelist

---

### Current Limitations (Free-Tier Services)

1. **Roboflow Rate Limiting**: Shared Gemini API key can cause rate limits with multiple users
2. **LLM Rate Limits**: Free Groq tier has request limits
3. **MongoDB Storage**: Free Atlas tier limited to 512MB
4. **Spoonacular API**: Limited daily requests on free tier


## Technologies

- **Groq** for providing fast LLM inference
- **Roboflow** for computer vision infrastructure
- **Spoonacular** for comprehensive recipe database
- **MongoDB Atlas** for reliable database hosting
- **Pollinations.ai** for AI image generation
- Academic mentor for guidance throughout development

---

**Made with ❤️ and AI by DishCovery Team**
