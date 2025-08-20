'use client';

import { useState } from 'react';
import Image from 'next/image';
import { CalendarTodayRounded, PlaceRounded, ConfirmationNumberRounded, AttachMoneyRounded } from '@mui/icons-material';

interface Booking {
  id: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  location: string;
  status: 'upcoming' | 'past' | 'cancelled';
  ticketType: string;
  price: number;
  bookingDate: string;
  eventImage: string;
}

const mockBookings: Booking[] = [
  {
    id: '1',
    eventName: 'Tech Conference 2024',
    eventDate: '2024-12-15',
    eventTime: '09:00 AM',
    location: 'Convention Center, Downtown',
    status: 'upcoming',
    ticketType: 'VIP Pass',
    price: 299,
    bookingDate: '2024-11-20',
    eventImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&h=200&fit=crop'
  },
  {
    id: '2',
    eventName: 'Music Festival',
    eventDate: '2024-12-20',
    eventTime: '06:00 PM',
    location: 'Central Park',
    status: 'upcoming',
    ticketType: 'General Admission',
    price: 89,
    bookingDate: '2024-11-25',
    eventImage: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=200&fit=crop'
  },
  {
    id: '3',
    eventName: 'Art Exhibition',
    eventDate: '2024-11-10',
    eventTime: '02:00 PM',
    location: 'Modern Art Museum',
    status: 'past',
    ticketType: 'Standard Entry',
    price: 25,
    bookingDate: '2024-10-15',
    eventImage: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=400&h=200&fit=crop'
  },
  {
    id: '4',
    eventName: 'Business Workshop',
    eventDate: '2024-11-05',
    eventTime: '10:00 AM',
    location: 'Business Center',
    status: 'past',
    ticketType: 'Workshop Pass',
    price: 150,
    bookingDate: '2024-10-20',
    eventImage: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=400&h=200&fit=crop'
  }
];

export default function MyBookings() {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');

  const filteredBookings = mockBookings.filter(booking => {
    if (filter === 'all') return true;
    return booking.status === filter;
  });

  const upcomingBookings = mockBookings.filter(b => b.status === 'upcoming');
  const pastBookings = mockBookings.filter(b => b.status === 'past');

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      upcoming: 'bg-green-100 text-green-800 border-green-200',
      past: 'bg-gray-100 text-gray-800 border-gray-200',
      cancelled: 'bg-red-100 text-red-800 border-red-200'
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusStyles[status as keyof typeof statusStyles]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-600">Total Bookings</p>
              <p className="text-xl sm:text-2xl font-semibold text-gray-900">{mockBookings.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-600">Upcoming Events</p>
              <p className="text-xl sm:text-2xl font-semibold text-gray-900">{upcomingBookings.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4 sm:p-6 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center">
            <div className="p-2 bg-gray-100 rounded-lg">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-600">Past Events</p>
              <p className="text-xl sm:text-2xl font-semibold text-gray-900">{pastBookings.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-8 px-4 sm:px-6">
            {[
              { key: 'all', label: 'All Bookings', count: mockBookings.length },
              { key: 'upcoming', label: 'Upcoming', count: upcomingBookings.length },
              { key: 'past', label: 'Past', count: pastBookings.length }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key as 'all' | 'upcoming' | 'past')}
                className={`py-3 sm:py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  filter === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2.5 rounded-full text-xs font-medium">
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Bookings List */}
        <div className="p-4 sm:p-6">
          {filteredBookings.length === 0 ? (
            <div className="text-center py-8 sm:py-12">
              <svg className="mx-auto h-8 w-8 sm:h-12 sm:w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 2z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No bookings found</h3>
              <p className="mt-1 text-sm text-gray-500">Get started by booking your first event.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => (
                <div key={booking.id} className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">
                  <div className="flex flex-col sm:flex-row sm:items-start space-y-3 sm:space-y-0 sm:space-x-4">
                    <div className="relative w-full sm:w-20 h-32 sm:h-20">
                      <Image
                        src={booking.eventImage}
                        alt={booking.eventName}
                        fill
                        className="object-cover rounded-lg"
                        unoptimized
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-2 sm:space-y-0">
                        <div className="flex-1">
                          <h3 className="text-base sm:text-lg font-semibold text-gray-900">{booking.eventName}</h3>
                          <p className="text-xs sm:text-sm text-gray-600 mt-1 flex items-center">
                            <CalendarTodayRounded fontSize="small" className="mr-1" /> {formatDate(booking.eventDate)} at {booking.eventTime}
                          </p>
                          <p className="text-xs sm:text-sm text-gray-600 mt-1 flex items-center">
                            <PlaceRounded fontSize="small" className="mr-1" /> {booking.location}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-2">
                            <span className="text-xs sm:text-sm text-gray-600 inline-flex items-center">
                              <ConfirmationNumberRounded fontSize="small" className="mr-1" /> {booking.ticketType}
                            </span>
                            <span className="text-xs sm:text-sm font-medium text-gray-900 inline-flex items-center">
                              <AttachMoneyRounded fontSize="small" className="mr-1" /> {booking.price}
                            </span>
                            {getStatusBadge(booking.status)}
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-xs text-gray-500">Booked on</p>
                          <p className="text-xs sm:text-sm text-gray-900">{formatDate(booking.bookingDate)}</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 mt-4">
                        {booking.status === 'upcoming' && (
                          <>
                            <button className="inline-flex items-center justify-center px-3 py-2 border border-transparent text-xs sm:text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200">
                              Download Ticket
                            </button>
                            <button className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 text-xs sm:text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors duration-200">
                              View Details
                            </button>
                          </>
                        )}
                        {booking.status === 'past' && (
                          <button className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 text-xs sm:text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors duration-200">
                            View Details
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


