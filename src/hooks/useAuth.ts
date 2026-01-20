import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface AuthUser {
  userId: string;
  userEmail: string;
  userName: string;
  userPhone?: string;
  userCompany?: string;
  accountType?: string;
}

export function useAuth(redirectTo?: string) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'include', // Include cookies
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
          setIsAuthenticated(true);
          if (process.env.NODE_ENV === 'development') {
            console.debug('[useAuth] User authenticated');
          }
        } else {
          setUser(null);
          setIsAuthenticated(false);
          if (process.env.NODE_ENV === 'development') {
            console.debug('[useAuth] Not authenticated, status:', response.status);
          }
          // Redirect to sign-up if redirectTo is specified and user is not authenticated
          if (redirectTo) {
            if (process.env.NODE_ENV === 'development') {
              console.debug('[useAuth] Redirecting to:', redirectTo);
            }
            router.push(redirectTo);
          }
        }
      } catch (error) {
        console.error('[useAuth] Auth check error:', error);
        setUser(null);
        setIsAuthenticated(false);
        if (redirectTo) {
          router.push(redirectTo);
        }
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [redirectTo, router]);

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      router.push('/auth');
    }
  };

  return { user, loading, isAuthenticated, logout };
}
