'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { CalendarMonthRounded, ConfirmationNumberRounded, CreditCardRounded, PersonRounded, EventRounded } from '@mui/icons-material';
import { useAuth } from '@/hooks/useAuth';

// Dynamic imports for code splitting - reduces initial bundle size
const MyBookings = dynamic(() => import('../../components/dashboard/MyBookings'), {
  loading: () => <DashboardSkeleton />,
  ssr: false,
});

const ETickets = dynamic(() => import('../../components/dashboard/ETickets'), {
  loading: () => <DashboardSkeleton />,
  ssr: false,
});

const PaymentHistory = dynamic(() => import('../../components/dashboard/PaymentHistory'), {
  loading: () => <DashboardSkeleton />,
  ssr: false,
});

const ProfileManagement = dynamic(() => import('../../components/dashboard/ProfileManagement'), {
  loading: () => <DashboardSkeleton />,
  ssr: false,
});

const MyEvents = dynamic(() => import('../../components/dashboard/MyEvents'), {
  loading: () => <DashboardSkeleton />,
  ssr: false,
});

// Skeleton loader for better UX during dynamic component loading
function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="bg-gray-200 animate-pulse h-40 rounded-lg" />
      <div className="bg-gray-200 animate-pulse h-24 rounded-lg" />
    </div>
  );
}

type DashboardTab = 'bookings' | 'tickets' | 'payments' | 'profile' | 'events';

export default function Dashboard() {
  const { user, loading, isAuthenticated } = useAuth('/auth');
  const [activeTab, setActiveTab] = useState<DashboardTab>('events');
  const [displayEmail, setDisplayEmail] = useState('');
  const [initials, setInitials] = useState('U');
  const [loadedTabs, setLoadedTabs] = useState<Set<DashboardTab>>(new Set(['events']));

  useEffect(() => {
    if (!loading) {
      if (user) {
        setDisplayEmail(user.userEmail);
        const letters = user.userName.split(/\s+/).map(s => s[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
        setInitials(letters || 'U');
      }
    }
  }, [user, loading]);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      return;
    }
    
    if (loading) {
      return;
    }
  }, [loading, isAuthenticated]);

  const tabs = [
    { id: 'events', label: 'My Events', icon: <EventRounded fontSize="small" /> },
    { id: 'bookings', label: 'My Bookings', icon: <CalendarMonthRounded fontSize="small" /> },
    { id: 'tickets', label: 'E-Tickets', icon: <ConfirmationNumberRounded fontSize="small" /> },
    { id: 'payments', label: 'Payment History', icon: <CreditCardRounded fontSize="small" /> },
    { id: 'profile', label: 'Profile', icon: <PersonRounded fontSize="small" /> },
  ];

  const handleTabChange = (tab: DashboardTab) => {
    setActiveTab(tab);
    setLoadedTabs(prev => new Set([...prev, tab]));
  };

  const renderTabContent = () => {
    if (!loadedTabs.has(activeTab)) {
      return <DashboardSkeleton />;
    }
    
    switch (activeTab) {
      case 'events':
        return <MyEvents />;
      case 'bookings':
        return <MyBookings />;
      case 'tickets':
        return <ETickets />;
      case 'payments':
        return <PaymentHistory />;
      case 'profile':
        return <ProfileManagement />;
      default:
        return <MyEvents />;
    }
  };

  // While loading, show a loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-green-50">
        <div className="text-center">
          <div className="inline-block">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

    // If not authenticated, the useAuth hook will redirect to /sign-up
    if (!isAuthenticated) {
      return null;
    }
  
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Creator Dashboard</h1>
                <p className="text-gray-600 mt-1">Manage your events and bookings</p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">Welcome back!</p>
                  <p className="text-sm text-gray-500">{displayEmail || 'Not signed in'}</p>
                </div>
                <div className="h-10 w-10 bg-green-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold text-lg">{initials}</span>
                </div>
              </div>
            </div>
          </div>
        </div>handleTabChange

        {/* Navigation Tabs */}
        <div className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as DashboardTab)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-green-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span className="text-lg">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {renderTabContent()}
        </div>
      </div>
    );
}


