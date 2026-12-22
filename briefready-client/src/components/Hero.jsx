import { Zap, Palette, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Hero = () => {
  const [showExample, setShowExample] = useState(false);
  const navigate = useNavigate();
  
  const exampleText = 
    'Build a modern e-commerce website for my clothing business. I need it quickly. Include payment options.';
  
  return (
    <section className="relative min-h-screen bg-gradient-to-b from-navy via-teal-600 to-gray-100 text-white overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-full h-full bg-[image] rotate-6 opacity-20 blur-[80px]">
        {/* abstract shapes */}
      </div>
      
      <div className="relative max-w-7xl mx-auto px-6 py-20 h-full flex flex-col items-center justify-center gap-6">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <svg width={48} height={48} viewBox="0 0 32 32" className="fill-white">
            <path d="M4 8h16c2.2 0 4-1.8 4-4v-4H4v4c0 2.2 1.8 4 4 4zm0-6c2.2 0 4 1.8 4 4v4h4V-2h-4v4c0 2.2 1.8 4 4 4H4c-2.2 0-4-1.8-4-4V-2zm26 11h-4v4h-2v-4h-4v2h4v4h2v-4h4v-2h-4zm-8 6c-1.1 0-2-.9-2-2h-4c0 1.1-.9 2-2 2s-2-.9-2-2h-4c0-1.1.9-2 2-2s2 .9 2 2h4c0-1.1-.9-2 2-2zm-4-10c-1.1 0-2-.9-2-2h-4c0 1.1-.9 2-2 2s-2 .9-2 2h-4c0-1.1.9-2 2-2s2 .9 2 2h4c0-1.1-.9-2-2-2zm-4 18c-1.1 0-2-.9-2-2h-4c0 1.1-.9 2-2 2s-2 .9-2 2h-4c0-1.1.9-2 2-2s2 .9 2 2h4c0 1.1-.9 2 2 2zm-4-10c-1.1 0-2-.9-2-2h.7l2-6H3.3C2.5 10.1 2 9.3 2 8.5 2 5.4 4.4 3 7.4 3h.5c.4 0 .7.1 1 .3l2 6H4zm28-8.4c-1.1 0-2-.9-2-2h-.7l-2-6h.6c1.8 0 2.9 1.1 2.9 3.4s-1.1 3.4-2.9 3.4h-.6z"/>
          </svg>
          <span className="text-2xl font-extrabold tracking-tighter">BriefReady</span>
        </div>
        
        {/* Headline */}
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4">
          Turn Unclear Requests<br/>Into Clear Project Briefs
        </h1>
        
        {/* Description */}
        <p className="text-lg md:text-xl text-white/80 max-w-2xl leading-relaxed">
          Clients communicate project requirements through informal messages. BriefReady analyzes these requests and converts them into structured project briefs, identifying confirmed requirements, unclear statements, and missing information—before development begins.
        </p>
        
        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-2xl">
          <button 
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-2 px-8 py-3 bg-white text-navy font-medium rounded-full shadow-lg hover:shadow-xl transition-shadow focus:outline-none focus:ring-2 focus:ring-navy focus:ring-offset-2"
          >
            <span>Start Analysing</span>
          </button>
          <button 
            onClick={() => setShowExample(true)}
            className="inline-flex items-center gap-2 px-8 py-3 bg-white/20 text-white rounded-full border border-white/30 hover:border-white/50 transition-colors"
          >
            Try Example
          </button>
        </div>
        
        {/* Feature highlights below buttons */}
        <div className="mt-8 flex gap-2 w-full">
          <div className="flex items-center gap-2 text-sm text-white/60">
            <Sparkles width={16} height={16} />
            Smart Analysis
          </div>
          <div className="flex items-center gap-2 text-sm text-white/60">
            <Palette width={16} height={16} />
            editable Brief
          </div>
          <div className="flex items-center gap-2 text-sm text-white/60">
            <Zap width={16} height={16} />
            Readiness Score
          </div>
        </div>
      </div>
      
      {/* Example request section (initially hidden, shows when user clicks Try Example) */}
      {showExample && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-white/20 backdrop-blur-md border border-white/30 rounded-2xl px-8 py-6 max-w-md text-center text-left">
          <p className="text-white/60 mb-4 text-sm leading-relaxed">
            "Build a modern e-commerce website for my clothing business. I need it quickly. Include payment options."
          </p>
          <button 
            onClick={() => {
              setShowExample(false);
              navigate('/dashboard', { state: { useExample: true } });
            }}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-navy text-white rounded-full font-medium hover:bg-teal-600 transition-colors"
          >
            Use This Example
          </button>
        </div>
      )}
    </section>
  );
};

export default Hero;