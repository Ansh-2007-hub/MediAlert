const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from './utils';
import { Home, Pill } from 'lucide-react';

import ProfileDropdown from './components/profile/ProfileDropdown';
import NavigationDropdown from './components/profile/NavigationDropdown';
import SplashScreen from './components/SplashScreen';
import LanguageSwitcher from './components/LanguageSwitcher';
import FloatingChatbot from './components/FloatingChatbot';

export default function Layout({ children, currentPageName }) {
  const [user, setUser] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    db.auth.me().then(setUser).catch(() => {});
    
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 3000);
    
    return () => clearTimeout(timer);
  }, []);

  const handleLogout = () => {
    setIsLoggingOut(true);
    setTimeout(() => {
      db.auth.logout();
    }, 2000);
  };

  if (showSplash || isLoggingOut) {
    return <SplashScreen />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50">
      <nav className="bg-white shadow-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-3 md:px-6">
          <div className="flex items-center justify-between h-14 md:h-16">
            <div className="flex items-center gap-2 md:gap-6">
              <Link to={createPageUrl('Home')} className="flex items-center gap-1.5 md:gap-2">
                <div className="bg-gradient-to-br from-red-500 to-rose-600 p-1.5 md:p-2 rounded-lg rotate-12">
                  <Pill className="w-4 h-4 md:w-5 md:h-5 text-white -rotate-12" />
                </div>
                <span className="text-base md:text-xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
                  MediAlert
                </span>
              </Link>
              
              <div className="flex items-center gap-1 md:gap-2">
                <Link to={createPageUrl('Home')}>
                  <button
                    className={`flex items-center gap-1 md:gap-2 px-2 md:px-3 py-1.5 md:py-2 rounded-lg transition-colors ${
                      currentPageName === 'Home'
                        ? 'bg-cyan-100 text-cyan-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Home className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                </Link>
                <NavigationDropdown currentPageName={currentPageName} />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <ProfileDropdown user={user} onLogout={handleLogout} />
            </div>
          </div>
        </div>
      </nav>

      <main>{children}</main>
      <FloatingChatbot />
      </div>
      );
      }