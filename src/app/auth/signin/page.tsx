"use client";
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import dynamic from 'next/dynamic';

const Lottie = dynamic(() => import('lottie-react'), { ssr: false });

// Decode JWT token (Google credential)
function decodeJWT(token: string) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Failed to decode JWT:', error);
    return null;
  }
}

function SignInContent() {
  const router = useRouter();
  const [signinData, setSigninData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [logoutAnimation, setLogoutAnimation] = useState<any>(null);

  useEffect(() => {
    fetch('/Logout.json')
      .then(res => res.json())
      .then(data => setLogoutAnimation(data))
      .catch(err => console.log('Animation load error:', err));
  }, []);

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSigninChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      setSigninData(prev => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked
      }));
    } else {
      setSigninData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    if (error) setError('');
  };

  const validateSigninForm = (): boolean => {
    if (!signinData.email.trim()) {
      setError('Email is required');
      return false;
    }
    if (!validateEmail(signinData.email)) {
      setError('Invalid email format');
      return false;
    }
    if (!signinData.password) {
      setError('Password is required');
      return false;
    }
    if (signinData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return false;
    }
    return true;
  };

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!validateSigninForm()) return;

    setLoading(true);

    try {
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: signinData.email,
          password: signinData.password,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        
        // Check if user profile not found (user hasn't signed up)
        if (response.status === 404 && errorData.error === 'User profile not found') {
          setError('Account not found. Please sign up first.');
          setTimeout(() => {
            router.push('/auth/signup');
          }, 2000);
          return;
        }
        
        throw new Error(errorData.error || 'Sign in failed');
      }

      await response.json();
      const userName = signinData.email.split('@')[0];
      setSuccess(`Welcome back, ${userName}!`);
      
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn(credentialResponse: any) {
    setGoogleLoading(true);
    setError('');
    
    try {
      if (!credentialResponse.credential) {
        throw new Error('No credential received from Google');
      }

      const decoded = decodeJWT(credentialResponse.credential);
      if (!decoded) {
        throw new Error('Failed to decode Google credential');
      }

      // Skip Google verification - backend will verify the token
      // Exchange Google credential for Firebase ID token
      const firebaseTokenResponse = await fetch('/api/auth/google/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          googleCredential: credentialResponse.credential,
        }),
      });

      if (!firebaseTokenResponse.ok) {
        const errorData = await firebaseTokenResponse.json();
        throw new Error(errorData.error || 'Failed to get Firebase token');
      }

      const { idToken } = await firebaseTokenResponse.json();

      // Now authenticate with backend using Firebase ID token
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          email: decoded.email || '',
          googleSignIn: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 404) {
          setError('Account not found. Please sign up first.');
          setTimeout(() => {
            router.push('/auth/signup');
          }, 2000);
          return;
        }
        throw new Error(errorData.error || 'Google sign-in failed');
      }

      await response.json();
      setSuccess('Successfully signed in with Google!');
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Google sign-in failed. Please try again.');
      if (process.env.NODE_ENV === 'development') {
        console.error('Google sign-in error:', error);
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  function handleGoogleError() {
    setGoogleLoading(false);
    setError('Google sign-in failed. Make sure your origin is configured in Google Cloud Console.');
    if (process.env.NODE_ENV === 'development') {
      console.error('Google authentication error');
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          {/* Animation Section */}
          <div className="hidden md:flex justify-center items-center">
            <div className="w-full max-w-sm">
              {logoutAnimation && (
                <Lottie 
                  animationData={logoutAnimation}
                  loop
                  autoplay
                  style={{ width: '100%', height: 'auto' }}
                />
              )}
            </div>
          </div>

          {/* Form Section */}
          <div className="w-full">
            <div className="flex items-center gap-4 mb-8">
              <Link
                href="/auth"
                className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition"
              >
                ←
              </Link>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Sign In</h1>
                <p className="text-gray-600">Access your organizer account</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
              {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 mx-6 mt-6">
                  <div className="flex items-center">
                    <span className="text-red-500 text-xl mr-3">⚠️</span>
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                </div>
              )}

              {success && (
                <div className="bg-green-50 border-l-4 border-green-500 p-4 mx-6 mt-6">
                  <div className="flex items-center">
                    <span className="text-green-500 text-xl mr-3">✓</span>
                    <p className="text-green-700 text-sm">{success}</p>
                  </div>
                </div>
              )}

              <div className="p-8">
                {/* Google Sign In Button */}
                <div className="mb-6 flex justify-center">
                  <GoogleLogin
                    onSuccess={handleGoogleSignIn}
                    onError={handleGoogleError}
                    text="signin_with"
                    shape="pill"
                    size="large"
                    theme="filled_blue"
                  />
                </div>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex-1 h-px bg-gray-200"></div>
                  <span className="text-sm text-gray-500">Or sign in with email</span>
                  <div className="flex-1 h-px bg-gray-200"></div>
                </div>

                <form onSubmit={handleSignIn} className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      value={signinData.email}
                      onChange={handleSigninChange}
                      placeholder="your@email.com"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-semibold text-gray-700">Password *</label>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-xs text-emerald-600 hover:underline font-semibold"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={signinData.password}
                      onChange={handleSigninChange}
                      placeholder="Enter your password"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                      required
                    />
                  </div>

                  <div className="flex items-center">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="rememberMe"
                        checked={signinData.rememberMe}
                        onChange={handleSigninChange}
                        className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                      />
                      <span className="text-sm text-gray-600">Remember me</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || googleLoading}
                    className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white py-3 rounded-xl font-semibold hover:opacity-95 transition disabled:opacity-60 disabled:cursor-not-allowed mt-6"
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>

                <p className="text-center text-sm text-gray-600 mt-6">
                  Don&apos;t have an account?{' '}
                  <Link
                    href="/auth/signup"
                    className="text-emerald-600 hover:underline font-semibold"
                  >
                    Create one here
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  if (!googleClientId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-red-600 font-semibold">Google Client ID not configured</p>
          <p className="text-gray-600 mt-2">Please set NEXT_PUBLIC_GOOGLE_CLIENT_ID in your environment variables</p>
        </div>
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <SignInContent />
    </GoogleOAuthProvider>
  );
}
