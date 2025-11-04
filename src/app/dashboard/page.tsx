'use client';

import { useState } from 'react';
import MyBookings from '../../components/dashboard/MyBookings';
import ETickets from '../../components/dashboard/ETickets';
import PaymentHistory from '../../components/dashboard/PaymentHistory';
import ProfileManagement from '../../components/dashboard/ProfileManagement';
import { CalendarMonthRounded, ConfirmationNumberRounded, CreditCardRounded, PersonRounded } from '@mui/icons-material';
import { useUser } from '@clerk/nextjs';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

type DashboardTab = 'bookings' | 'tickets' | 'payments' | 'profile';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('bookings');
  const { user, isSignedIn } = useUser();
  const [isCreator, setIsCreator] = useState<boolean | null>(null);
  const router = useRouter();
  const displayEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || '';
  const initials = (() => {
    const name = user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || displayEmail;
    const letters = String(name).split(/\s+/).map(s => s[0]).filter(Boolean).slice(0,2).join('').toUpperCase();
    return letters || 'U';
  })();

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

  useEffect(() => {
    // If not signed in, show sign-in UI (do not fetch).
    if (!isSignedIn) {
      setIsCreator(false);
      return;
    }

    // Fetch events and check whether the signed-in user is the organizer (creator)
    const abort = new AbortController();
    (async () => {
      try {
        const res = await fetch('/api/events', { signal: abort.signal });
        if (!res.ok) {
          setIsCreator(false);
          return;
        }
        const json = await res.json();
        const events: any[] = Array.isArray(json?.events) ? json.events : [];
        // Match by organizer field. We store organizer as the creator's Clerk user id when publishing.
        // Use `displayEmail` (derived from Clerk user) instead of `user.email` which doesn't exist on the Clerk UserResource type.
        const matches = events.filter((e) => e.organizer === user?.id || e.organizer === user?.primaryEmailAddress?.emailAddress || e.organizer === displayEmail);
        setIsCreator(matches.length > 0);
      } catch (err) {
        if ((err as any)?.name === 'AbortError') return;
        setIsCreator(false);
      }
    })();

    return () => abort.abort();
  }, [isSignedIn, user, displayEmail]);

  // While we are determining creator status, show a loading state to avoid flashing
  if (isCreator === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="loader mb-4">Loading…</div>
        </div>
      </div>
    );
  }

  // If we know user is not a creator, show a helpful call-to-action instead of the dashboard
  if (isCreator === false) {
    if (!isSignedIn) {
      // not signed in: show sign in CTA
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="max-w-md text-center bg-white p-8 rounded-xl shadow">
            <h2 className="text-xl font-semibold">Please sign in</h2>
            <p className="mt-2 text-sm text-gray-600">You need to sign in to access the creator dashboard.</p>
            <div className="mt-4">
              <button
                onClick={() => router.push('/sign-in')}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white"
              >
                Sign in
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Signed in but not a creator yet
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="max-w-lg text-center bg-white p-8 rounded-xl shadow">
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
    );
  }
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
                <p className="text-sm font-medium text-gray-900">{isSignedIn ? 'Welcome back!' : 'Welcome'}</p>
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


