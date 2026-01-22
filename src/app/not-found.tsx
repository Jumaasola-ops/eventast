'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function NotFound() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push('/');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  const handleGoBack = () => {
    router.back();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4">
      <div className="text-center max-w-lg">
        <div className="mb-8">
          <div className="mb-6 animate-bounce">
            <h1 className="text-9xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
              404
            </h1>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Page Not Found
          </h2>
          <p className="text-lg text-gray-600 mb-2">
            Sorry, the page you&apos;re looking for doesn&apos;t exist.
          </p>
          <p className="text-sm text-gray-500">
            It might have been moved or deleted.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
          <button
            onClick={handleGoBack}
            className="inline-flex items-center justify-center px-6 py-3 bg-gray-700 hover:bg-gray-800 text-white font-semibold rounded-lg transition-all duration-200 active:scale-95"
          >
            ← Go Back
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all duration-200 active:scale-95"
          >
            Back to Home
          </Link>
          <Link
            href="/events"
            className="inline-flex items-center justify-center px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition-all duration-200 active:scale-95"
          >
            Browse Events
          </Link>
        </div>

        <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            Auto-redirecting to home in <span className="font-bold text-blue-900">{countdown}s</span>
          </p>
        </div>

        <div className="pt-8 border-t border-gray-300">
          <p className="text-sm text-gray-600 mb-3">
            Looking for something specific?
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href="/dashboard"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
            >
              Dashboard
            </Link>
            <span className="text-gray-400">•</span>
            <Link
              href="/bookings"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
            >
              My Bookings
            </Link>
            <span className="text-gray-400">•</span>
            <Link
              href="/about"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
            >
              About
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
