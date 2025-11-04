import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';
import { Search, Sparkles, Heart, Calendar, ArrowRight } from 'lucide-react';

const Home = () => {
  const { user } = useContext(AuthContext);

  return (
    <div className="fade-in-up">
      <section className="py-20 text-center">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-gray-900">
            Discover Your Next
            <br />
            <span className="text-orange-500">Favorite Recipe</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Find recipes by ingredients, generate custom meals with AI, and plan your weekly menu effortlessly
          </p>
          <div className="flex gap-4 justify-center">
            {user ? (
              <Link to="/dashboard" className="inline-flex items-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition">
                Start Cooking
                <ArrowRight size={20} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="inline-flex items-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition">
                  Get Started Free
                  <ArrowRight size={20} />
                </Link>
                <Link to="/login" className="inline-flex items-center gap-2 px-6 py-3 border-2 border-orange-500 text-orange-500 rounded-lg hover:bg-orange-50 transition">
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white/60">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { icon: <Search size={40} />, title: 'Smart Recipe Search', desc: 'Find recipes based on ingredients you have' },
              { icon: <Sparkles size={40} />, title: 'AI Generator', desc: 'Create custom recipes with AI' },
              { icon: <Heart size={40} />, title: 'Save Favorites', desc: 'Build your personal cookbook' },
              { icon: <Calendar size={40} />, title: 'Meal Planning', desc: 'Plan your weekly meals' }
            ].map((feature, idx) => (
              <div key={idx} className="text-center p-6 bg-white rounded-xl shadow-md hover:shadow-lg transition">
                <div className="text-orange-500 mb-4 flex justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-600 text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;