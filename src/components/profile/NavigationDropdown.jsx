import React, { useState, useRef, useEffect } from 'react';
import { Menu, Pill, Calendar, Users, BarChart3, Activity, Brain, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../../utils';

export default function NavigationDropdown({ currentPageName }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const menuItems = [
    { name: 'Medications', icon: Pill, page: 'Medications' },
    { name: 'Medical Tests', icon: Calendar, page: 'MedicalTests' },
    { name: 'Family Dashboard', icon: Users, page: 'FamilyDashboard' },
    { name: 'Achievements', icon: Trophy, page: 'Achievements' },
    { name: 'Reports & Analytics', icon: BarChart3, page: 'Reports' },
    { name: 'Health Tracking', icon: Activity, page: 'HealthTracking' },
    { name: 'Doctor Consultations', icon: Calendar, page: 'DoctorConsultations' },
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <Menu className="w-5 h-5 text-gray-700" />
        <span className="font-medium text-gray-700">Menu</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPageName === item.page;
            
            return (
              <Link key={item.page} to={createPageUrl(item.page)} onClick={() => setIsOpen(false)}>
                <button
                  className={`w-full flex items-center gap-3 px-4 py-2.5 transition-colors text-left ${
                    isActive
                      ? 'bg-cyan-50 text-cyan-700'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="font-medium">{item.name}</span>
                </button>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}