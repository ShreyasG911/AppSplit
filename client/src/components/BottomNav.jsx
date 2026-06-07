import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Users, Activity, Settings } from 'lucide-react';

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Groups', icon: Users, exact: true },
    { path: '/friends', label: 'Friends', icon: Users },
    { path: '/activity', label: 'Activity', icon: Activity },
    { path: '/profile', label: 'Profile', icon: Settings },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-surface/80 backdrop-blur-lg border-t border-white/5 py-4 px-6 flex justify-between max-w-md mx-auto z-50">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);
        
        return (
          <button 
            key={item.label}
            onClick={() => navigate(item.path)}
            className={`flex flex-col items-center transition-colors ${isActive ? 'text-primary' : 'text-slate-500 hover:text-white'}`}
          >
            <Icon size={20} className={`mb-1 ${isActive ? '' : item.label === 'Friends' ? 'opacity-50' : ''}`} />
            <span className="text-[10px] font-medium">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default BottomNav;
