import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface AuthUser {
  userId: string;
  userEmail: string;
  userName: string;
  userPhone?: string;
  userCompany?: string;
}

export function useAuth(redirectTo?: string) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = () => {
      try {
        const userId = localStorage.getItem('userId');
        const userEmail = localStorage.getItem('userEmail');
        const userName = localStorage.getItem('userName');
        const userPhone = localStorage.getItem('userPhone');
        const userCompany = localStorage.getItem('userCompany');

        if (userId && userEmail && userName) {
          setUser({
            userId,
            userEmail,
            userName,
            userPhone: userPhone || undefined,
            userCompany: userCompany || undefined,
          });
        } else {
          setUser(null);
          // Redirect to sign-up if redirectTo is specified and user is not authenticated
          if (redirectTo) {
            router.push(redirectTo);
          }
        }
      } catch (error) {
        console.error('Auth check error:', error);
        setUser(null);
        if (redirectTo) {
          router.push(redirectTo);
        }
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [redirectTo, router]);

  const logout = () => {
    localStorage.removeItem('userId');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    localStorage.removeItem('userPhone');
    localStorage.removeItem('userCompany');
    localStorage.removeItem('accountType');
    setUser(null);
    router.push('/sign-up');
  };

  return { user, loading, isAuthenticated: user !== null, logout };
}
