import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import { useState } from 'react';

const Home = () => {
  const [showExample, setShowExample] = useState(false);
  const exampleText = 
    'Build a modern e-commerce website for my clothing business. I need it quickly. Include payment options.';
  
  const handleAnalyze = () => {
    // Navigate to analysis or show example
    setShowExample(true);
  };
  
  return (
    <div>
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-6 pb-12">
        <Hero showExample={showExample} setShowExample={setShowExample} />
      </main>
    </div>
  );
};

export default Home;