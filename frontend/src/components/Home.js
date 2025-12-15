import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChefHat, Sparkles, Camera, Search, TrendingUp, Heart, Clock, Users } from 'lucide-react';

const Home = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Search size={32} />,
      title: "Search Recipe",
      description: "Find real and reliable recipes based on ingredients you already have at home",
      gradient: "from-orange-500 to-amber-500",
      link: "/search-recipe"
    },
    {
      icon: <Camera size={32} />,
      title: "Fridge Analyzer",
      description: "Snap a photo of your fridge and our computer vision AI will identify all ingredients automatically",
      gradient: "from-blue-500 to-cyan-500",
      link: "/fridge-analyzer"
    },
    {
      icon: <Sparkles size={32} />,
      title: "AI Recipe Generator",
      description: "Enter your available ingredients and let our AI create personalized, creative recipes just for you",
      gradient: "from-purple-500 to-pink-500",
      link: "/ai-generator"
    },
    {
      icon: <Heart size={32} />,
      title: "Save Favorites",
      description: "Bookmark your favorite recipes and access them anytime. Build your personal cookbook",
      gradient: "from-red-500 to-pink-500",
      link: "/profile"
    }
  ];

  const benefits = [
    {
      icon: <Clock size={24} />,
      title: "Save Time",
      description: "No more endless searching for recipes. Get instant suggestions based on what you have."
    },
    {
      icon: <TrendingUp size={24} />,
      title: "Reduce Waste",
      description: "Use ingredients before they expire. Make the most of what's in your fridge."
    },
    {
      icon: <Sparkles size={24} />,
      title: "Discover New Dishes",
      description: "Explore creative recipes you wouldn't have thought of on your own."
    }
  ];

  const steps = [
    {
      number: "1",
      title: "Add Your Ingredients",
      description: "Type them in, search recipes, or snap a photo of your fridge"
    },
    {
      number: "2",
      title: "Get AI Recommendations",
      description: "Our AI analyzes your ingredients and suggests personalized recipes"
    },
    {
      number: "3",
      title: "Start Cooking",
      description: "Follow step-by-step instructions and create delicious meals"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-amber-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8">
              <div>
                <h1 className="font-serif text-6xl font-bold text-gray-900 leading-tight mb-6">
                  Turn Your Ingredients Into{' '}
                  <span className="bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
                    Amazing Recipes
                  </span>
                </h1>
                <p className="text-xl text-gray-600 leading-relaxed">
                  AI-powered recipe discovery that reduces waste and sparks creativity. Find recipes, generate custom dishes, and view your favorites anytime.
                </p>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={() => navigate('/ai-generator')}
                  className="px-8 py-4 bg-orange-600 text-white rounded-xl font-semibold text-lg hover:bg-orange-700 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center gap-2"
                >
                  Start Cooking
                  <ChefHat size={20} />
                </button>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-3 gap-4 pt-8">
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20 shadow-lg">
                  <div className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent mb-2">
                    TIME SAVED
                  </div>
                  <div className="text-sm text-gray-600 font-medium">
                    Immediate Recipe Suggestions
                  </div>
                </div>
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20 shadow-lg">
                  <div className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent mb-2">
                    REDUCE WASTE
                  </div>
                  <div className="text-sm text-gray-600 font-medium">
                    Use Ingredients Before They Expire
                  </div>
                </div>
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20 shadow-lg">
                  <div className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent mb-2">
                    NEW DISHES
                  </div>
                  <div className="text-sm text-gray-600 font-medium">
                    Unique AI-Generated Recipes
                  </div>
                </div>
              </div>
            </div>

            {/* Right Image */}
            <div className="relative">
              <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-white/20">
                <img
                  src="https://plus.unsplash.com/premium_photo-1723575678424-3a3af3e4bb86?q=80&w=1208&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
                  alt="People cooking together"
                  className="w-full h-[600px] object-cover"
                />
                {/* Floating Badge */}
                <div className="absolute bottom-8 left-8 bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/20 max-w-xs">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                      <Sparkles className="text-white" size={24} />
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 text-lg">AI-Powered</div>
                      <div className="text-gray-600 text-sm">Smart Recipe Generation</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-br from-amber-50 via-orange-50 to-amber-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-serif text-5xl font-bold text-gray-900 mb-4">
              Amazing Features
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Everything you need to transform your cooking experience
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <button
                key={index}
                onClick={() => navigate(feature.link)}
                className="group bg-white/95 backdrop-blur-sm rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all hover:-translate-y-1 border border-white/20 text-left"
              >
                <div className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-xl flex items-center justify-center mb-6 text-white group-hover:scale-110 transition-transform`}>
                  {feature.icon}
                </div>
                <h3 className="font-serif text-2xl font-bold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gradient-to-br from-amber-50 via-orange-50 to-amber-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-serif text-5xl font-bold text-gray-900 mb-4">
              Why Choose DishCovery?
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => (
              <div key={index} className="bg-white/95 backdrop-blur-sm rounded-2xl p-8 shadow-lg border border-white/20">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center mb-6 text-white">
                  {benefit.icon}
                </div>
                <h3 className="font-serif text-2xl font-bold text-gray-900 mb-4">
                  {benefit.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-gradient-to-br from-amber-50 via-orange-50 to-amber-50 text-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-serif text-5xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Get started in three simple steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-6 shadow-xl">
                  {step.number}
                </div>
                <h3 className="font-serif text-2xl font-bold text-gray-900 mb-4">
                  {step.title}
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-gradient-to-br from-orange-500 to-amber-500 rounded-3xl p-12 shadow-2xl">
            <h2 className="font-serif text-4xl font-bold text-white mb-4">
              Ready to Transform Your Cooking?
            </h2>
            <p className="text-xl text-orange-50 mb-8 max-w-2xl mx-auto">
              Join DishCovery today and discover a world of delicious possibilities. It's free, it's fun, and it's delicious!
            </p>
            <button
              onClick={() => navigate('/signup')}
              className="px-10 py-4 bg-white text-orange-600 rounded-xl font-bold text-lg hover:bg-gray-50 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
            >
              Get Started Free
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            {/* Brand Column */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-lg flex items-center justify-center">
                  <ChefHat className="text-white" size={24} />
                </div>
                <span className="font-serif text-2xl font-bold bg-gradient-to-r from-orange-500 to-amber-500 bg-clip-text text-transparent">
                  DishCovery
                </span>
              </div>
              <p className="text-gray-400 leading-relaxed mb-6">
                AI-Powered Recipe Discovery & Meal Planning Platform
              </p>
            </div>

            {/* Features Column */}
            <div>
              <h4 className="font-semibold text-lg mb-4">Features</h4>
              <ul className="space-y-2">
                <li><button onClick={() => navigate('/search-recipe')} className="text-gray-400 hover:text-orange-500 transition-colors">Recipe Search</button></li>
                <li><button onClick={() => navigate('/ai-generator')} className="text-gray-400 hover:text-orange-500 transition-colors">AI Generator</button></li>
                <li><button onClick={() => navigate('/fridge-analyzer')} className="text-gray-400 hover:text-orange-500 transition-colors">Fridge Analyzer</button></li>
                <li><button onClick={() => navigate('/profile')} className="text-gray-400 hover:text-orange-500 transition-colors">My Favorites</button></li>
              </ul>
            </div>

            {/* Company Column */}
            <div>
              <h4 className="font-semibold text-lg mb-4">Company</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">About Us</a></li>
                <li><a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">Blog</a></li>
                <li><a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-sm">
              © 2024 DishCovery. All rights reserved.
            </p>
            <div className="flex gap-6">
              <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors text-sm">Privacy Policy</a>
              <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors text-sm">Terms of Service</a>
              <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors text-sm">Cookie Policy</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;