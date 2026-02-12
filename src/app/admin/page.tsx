'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminDashboard from '@/components/admin/AdminDashboard';

export default function AdminPage() {
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'include',
        });

        if (!res.ok) {
          // Not authenticated, redirect to login
          router.push('/login/admin');
          return;
        }

        // Authenticated, allow page to render
        setIsReady(true);
      } catch (error) {
        console.error('Auth check failed:', error);
        router.push('/login/admin');
      }
    };

    checkAuth();
  }, [router]);

  // Show loading state while checking authentication
  if (!isReady) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="w-12 h-12 border-4 border-gray-300 border-t-emerald-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-gray-600">Verifying access...</p>
        </div>
      </div>
    );
  }

  return <AdminDashboard />;
}
