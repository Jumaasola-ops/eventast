'use client';

import { useState, useEffect } from 'react';
import MyBookings from '../../components/dashboard/MyBookings';
import ETickets from '../../components/dashboard/ETickets';
import PaymentHistory from '../../components/dashboard/PaymentHistory';
import ProfileManagement from '../../components/dashboard/ProfileManagement';
import { CalendarMonthRounded, ConfirmationNumberRounded, CreditCardRounded, PersonRounded } from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

type DashboardTab = 'bookings' | 'tickets' | 'payments' | 'profile';

export default function Dashboard() {
  const router = useRouter();
  const { user, loading, isAuthenticated } = useAuth('/sign-up');
  const [activeTab, setActiveTab] = useState<DashboardTab>('bookings');
  const [displayEmail, setDisplayEmail] = useState('');
  const [initials, setInitials] = useState('U');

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
    { id: 'bookings', label: 'My Bookings', icon: <CalendarMonthRounded fontSize="small" /> },
    { id: 'tickets', label: 'E-Tickets', icon: <ConfirmationNumberRounded fontSize="small" /> },
    { id: 'payments', label: 'Payment History', icon: <CreditCardRounded fontSize="small" /> },
    { id: 'profile', label: 'Profile', icon: <PersonRounded fontSize="small" /> },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'bookings':
        return <MyBookings />;
      case 'tickets':
        return <ETickets />;
      case 'payments':
        return <PaymentHistory />;
      case 'profile':
        return <ProfileManagement />;
      default:
        return <MyBookings />;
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
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <h2 className="text-xl font-semibold">Creator dashboard is for event creators</h2>
            <p className="mt-2 text-sm text-gray-600">It looks like you have not published any events yet. Create your first event to access the creator dashboard.</p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                onClick={() => router.push('/events/create')}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white"
              >
                Create event
              </button>
              <button
                onClick={() => router.push('/')}
                className="px-4 py-2 rounded-lg border border-gray-200"
              >
                Back to home
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">User Dashboard</h1>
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
      </div>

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


