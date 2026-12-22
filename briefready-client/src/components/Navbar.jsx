import { Menu, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  const [open, setOpen] = useState(false);
  
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <svg width={32} height={32} viewBox="0 0 32 32" className="fill-current text-navy">
            <path d="M4 8h16c2.2 0 4-1.8 4-4v-4H4v4c0 2.2 1.8 4 4 4zm0-6c2.2 0 4 1.8 4 4v4h4V-2h-4v4c0 2.2 1.8 4 4 4H4c-2.2 0-4-1.8-4-4V-2zm26 11h-4v4h-2v-4h-4v2h4v4h2v-4h4v-2h-4zm-8 6c-1.1 0-2-.9-2-2h-4c0 1.1-.9 2-2 2s-2-.9-2-2h-4c0-1.1.9-2 2-2s2 .9 2 2h4c0-1.1-.9-2-2-2s-2-.9-2-2h4c0 1.1.9 2 2 2zm-4-10c-1.1 0-2-.9-2-2h-4c0 1.1-.9 2-2 2s-2 .9-2 2h-4c0-1.1.9-2 2-2s2 .9 2 2h4c0-1.1-.9-2-2-2zm0 18c-1.1 0-2-.9-2-2h-4c0 1.1-.9 2-2 2s-2 .9-2 2h-4c0-1.1.9-2 2-2s2 .9 2 2h4c0 1.1-.9 2 2 2zM4 18c-1.1 0-2-.9-2-2h.7l2-6H3.3C2.5 10.1 2 9.3 2 8.5 2 5.4 4.4 3 7.4 3h.5c.4 0 .7.1 1 .3l2 6H4zm28-8.4c-1.1 0-2-.9-2-2h-.7l-2-6h.6c1.8 0 2.9 1.1 2.9 3.4s-1.1 3.4-2.9 3.4h-.6z"/>
          </svg>
          <span className="text-xl font-bold text-navy">BriefReady</span>
        </Link>
        
        <div className="hidden md:flex items-center gap-8">
          <Link to="/" className="text-gray-600 hover:text-navy font-medium transition-colors px-3 py-1 rounded text-sm">
            Home
          </Link>
          <Link to="/dashboard" className="text-gray-600 hover:text-navy font-medium transition-colors px-3 py-1 rounded text-sm">
            Dashboard
          </Link>
        </div>
        
        <button 
          onClick={() => setOpen(!open)}
          className="md:hidden p-2"
          aria-label="Open menu"
        >
          {open ? <LogOut size={24} /> : <Menu size={24} />}
        </button>
      </div>
      
      {/* Mobile menu */}
      {open && (
        <div className="fixed inset-0 z-40 bg-white pt-24 p-6">
          <Link to="/" onClick={() => setOpen(false)} className="block px-6 py-3 text-lg text-navy hover:bg-gray-50 transition-colors">Home</Link>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="block px-6 py-3 text-lg text-navy hover:bg-gray-50 transition-colors">Dashboard</Link>
          <button 
            onClick={() => setOpen(false)}
            className="absolute top-6 right-6 p-2"
            aria-label="Close menu"
          >
            <LogOut size={24} />
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;