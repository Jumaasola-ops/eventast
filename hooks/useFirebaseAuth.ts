import { useState, useCallback } from 'react';
import { auth } from '@/lib/firebase';
import {
  signOut,
  onAuthStateChanged,
  User,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export function useFirebaseAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  // Initialize auth state persistence
  useState(() => {
    setPersistence(auth, browserLocalPersistence).catch((error) => {
      console.error('Persistence setup error:', error);
    });

    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        setAuthState({
          user,
          loading: false,
          error: null,
        });
      },
      (error) => {
        console.error('Auth state change error:', error);
        setAuthState((prev) => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
      }
    );

    return () => unsubscribe();
  });

  /**
   * Sign up with email and password via API
   */
  const signup = useCallback(
    async (
      firstName: string,
      lastName: string,
      email: string,
      company: string,
      phone: string,
      password: string
    ) => {
      try {
        setAuthState((prev) => ({ ...prev, loading: true, error: null }));

        const response = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            firstName,
            lastName,
            email,
            company,
            phone,
            password,
          }),
          credentials: 'include',
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Sign up failed');
        }

        const data = await response.json();

        setAuthState((prev) => ({
          ...prev,
          loading: false,
          user: auth.currentUser,
        }));

        return { success: true, data };
      } catch (error: any) {
        const errorMessage = error.message || 'Sign up failed';
        setAuthState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }));
        throw error;
      }
    },
    []
  );

  /**
   * Sign in with email and password via API
   */
  const signin = useCallback(async (email: string, password: string) => {
    try {
      setAuthState((prev) => ({ ...prev, loading: true, error: null }));

      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Sign in failed');
      }

      const data = await response.json();

      setAuthState((prev) => ({
        ...prev,
        loading: false,
        user: auth.currentUser,
      }));

      return { success: true, data };
    } catch (error: any) {
      const errorMessage = error.message || 'Sign in failed';
      setAuthState((prev) => ({
        ...prev,
        loading: false,
        error: errorMessage,
      }));
      throw error;
    }
  }, []);

  /**
   * Sign out
   */
  const logout = useCallback(async () => {
    try {
      setAuthState((prev) => ({ ...prev, loading: true, error: null }));
      await signOut(auth);
      setAuthState({ user: null, loading: false, error: null });
    } catch (error: any) {
      setAuthState((prev) => ({
        ...prev,
        loading: false,
        error: error.message,
      }));
      throw error;
    }
  }, []);

  return {
    ...authState,
    signup,
    signin,
    logout,
  };
}
