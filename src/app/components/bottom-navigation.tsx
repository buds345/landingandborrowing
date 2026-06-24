import React from 'react';
import { Home, Clock, User, LayoutDashboard } from 'lucide-react';
import { View, UserRole } from '../App';

interface BottomNavigationProps {
  currentView: View;
  currentRole?: UserRole;
  onNavigate: (view: View) => void;
}

export function BottomNavigation({ currentView, currentRole, onNavigate }: BottomNavigationProps) {
  const navItems = [
    { view: 'home' as View, icon: LayoutDashboard, label: currentRole === 'lender' ? 'Dashboard' : 'Dashboard' },
    { view: 'history' as View, icon: Clock, label: 'History' },
    { view: 'profile' as View, icon: User, label: 'Profile' },
  ];

  return (
    <div className="bg-[var(--makhi-cream)] border-t border-[var(--makhi-border)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.view;

          return (
            <button
              key={item.view}
              onClick={() => onNavigate(item.view)}
              className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
                isActive
                  ? 'text-[var(--makhi-brown-dark)]'
                  : 'text-[var(--makhi-muted)] hover:text-[var(--makhi-brown)]'
              }`}
            >
              <Icon className={`w-6 h-6 ${isActive ? 'text-[var(--makhi-brown)]' : ''}`} />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}