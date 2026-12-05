'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuthContext } from '@/context/AuthContext';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { 
  User, 
  Settings, 
  Bell, 
  LogOut, 
  HelpCircle, 
  Shield,
  BarChart3,
  ChevronRight
} from 'lucide-react';

export function ProfileDropdown() {
  const { user, trialUser, isTrial, logout, getInitials, getFullName } = useAuthContext();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const menuItems = [
    // Account settings belong to organization users; trial accounts manage
    // themselves under Trial Preferences
    ...(isTrial ? [] : [{
      section: 'Account',
      items: [
        {
          icon: User,
          label: 'Profile Settings',
          href: '/profile',
          description: 'Manage your account details'
        },
        {
          icon: Settings,
          label: 'Settings',
          href: '/settings',
          description: 'Organization and app settings'
        },
        {
          icon: Bell,
          label: 'Notifications',
          href: '/settings?tab=notifications',
          description: 'Manage notification settings'
        },
        {
          icon: BarChart3,
          label: 'Usage',
          href: '/usage',
          description: 'Monthly usage history'
        }
      ]
    }]),
    ...(isTrial
      ? [
          {
            section: 'Trial Account',
            items: [
              {
                icon: HelpCircle,
                label: 'Trial Preferences',
                href: '/preferences',
                description: 'Manage trial limits and upgrades'
              }
            ]
          }
        ]
      : [
          {
            section: 'Help & Security',
            items: [
              {
                icon: HelpCircle,
                label: 'Help & Support',
                href: '/help',
                description: 'Get help and documentation'
              },
              {
                icon: Shield,
                label: 'Privacy & Security',
                href: '/settings?tab=privacy',
                description: 'Security and privacy settings'
              }
            ]
          }
        ])
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        type="button" 
        className="flex items-center rounded-full cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Account menu"
      >
        <div className="bg-primary text-white flex-shrink-0 rounded-full h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center hover:bg-primary-hover transition-colors">
          <span className="text-sm font-medium">{getInitials()}</span>
        </div>
      </button>

      {isOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-lg shadow-lg bg-surface border border-gray-200 focus:outline-none z-50 flex flex-col max-h-[calc(100dvh-5rem)]">
          {/* User Info Header - Fixed at top */}
          <div className="flex-shrink-0 px-4 py-4 border-b border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="bg-primary text-white flex-shrink-0 rounded-full h-12 w-12 flex items-center justify-center">
                <span className="text-lg font-medium">{getInitials()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-medium text-gray-900 truncate">{getFullName()}</p>
                <p className="text-sm text-gray-500 truncate">{isTrial ? trialUser?.email : user?.email}</p>
              </div>
            </div>
          </div>

          {/* Theme */}
          <div className="flex-shrink-0 px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Theme</p>
            <ThemeToggle />
          </div>

          {/* Menu Items - ONLY THIS SECTION SCROLLS */}
          <div className="flex-1 overflow-y-auto py-2">
            {menuItems.map((section, sectionIndex) => (
              <div key={section.section}>
                {sectionIndex > 0 && <div className="border-t border-gray-100 my-2"></div>}
                <div className="px-3 py-2">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    {section.section}
                  </p>
                </div>
                {section.items.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer group"
                    onClick={() => setIsOpen(false)}
                  >
                    <item.icon className="mr-3 h-4 w-4 text-gray-400 group-hover:text-gray-500" />
                    <div className="flex-1">
                      <p className="font-medium">{item.label}</p>
                      <p className="text-xs text-gray-500">{item.description}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-500" />
                  </Link>
                ))}
              </div>
            ))}
          </div>

          {/* Logout - Fixed at bottom, ALWAYS VISIBLE */}
          <div className="flex-shrink-0 border-t border-gray-100">
            <button 
              onClick={() => {
                logout();
                setIsOpen(false);
              }}
              className="w-full flex items-center px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="mr-3 h-4 w-4" />
              <span className="font-medium">Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
