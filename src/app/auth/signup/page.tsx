"use client";
import Link from 'next/link';
import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

const Lottie = dynamic(() => import('lottie-react'), { ssr: false });

export default function SignUpPage() {
  const router = useRouter();
  const [signupData, setSignupData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'fair' | 'good' | 'strong' | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [loginAnimation, setLoginAnimation] = useState<any>(null);

  useEffect(() => {
    fetch('/Login.json')
      .then(res => res.json())
      .then(data => setLoginAnimation(data))
      .catch(err => console.log('Animation load error:', err));
  }, []);

  const calculatePasswordStrength = useCallback((pwd: string) => {
    if (!pwd) return null;
    let strength = 0;
    if (pwd.length >= 8) strength++;
    if (pwd.length >= 12) strength++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) strength++;
    if (/[0-9]/.test(pwd)) strength++;
    if (/[^a-zA-Z0-9]/.test(pwd)) strength++;

    if (strength <= 1) return 'weak';
    if (strength === 2) return 'fair';
    if (strength === 3) return 'good';
    return 'strong';
  }, []);

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const getStrengthColor = (strength: string | null) => {
    switch (strength) {
      case 'weak': return 'bg-red-500';
      case 'fair': return 'bg-yellow-500';
      case 'good': return 'bg-blue-500';
      case 'strong': return 'bg-green-500';
      default: return 'bg-gray-300';
    }
  };

  const handleSignupChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      setSignupData(prev => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked
      }));
    } else {
      setSignupData(prev => ({
        ...prev,
        [name]: value
      }));
      
      if (name === 'password') {
        setPasswordStrength(calculatePasswordStrength(value));
      }
    }
    
    if (error) setError('');
  };

  const validateSignupForm = (): boolean => {
    if (!signupData.firstName.trim()) {
      setError('First name is required');
      return false;
    }
    if (!signupData.lastName.trim()) {
      setError('Last name is required');
      return false;
    }
    if (!signupData.email.trim()) {
      setError('Email is required');
      return false;
    }
    if (!validateEmail(signupData.email)) {
      setError('Invalid email format');
      return false;
    }
    if (!signupData.company.trim()) {
      setError('Organization/Company name is required');
      return false;
    }
    if (signupData.phone && !/^[0-9\s+\-()]+$/.test(signupData.phone)) {
      setError('Invalid phone format');
      return false;
    }
    if (signupData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return false;
    }
    if (signupData.password !== signupData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }
    if (!signupData.agreeTerms) {
      setError('You must agree to the terms and conditions');
      return false;
    }
    return true;
  };

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!validateSignupForm()) return;

    setLoading(true);

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: signupData.firstName,
          lastName: signupData.lastName,
          email: signupData.email,
          company: signupData.company,
          phone: signupData.phone,
          password: signupData.password,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Sign up failed');
      }

      await response.json();
      setSuccess(`Welcome ${signupData.firstName}! Your account has been created.`);
      
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setGoogleLoading(true);
    setError('');
    
    try {
      // Dynamically import Firebase modules
      const { signInWithPopup, GoogleAuthProvider } = await import('firebase/auth');
      const { auth } = await import('@/lib/firebase');

      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      const user = result.user;
      const email = user.email;
      const name = user.displayName || 'User';
      const [firstName, ...lastNameParts] = name.split(' ');
      const lastName = lastNameParts.join(' ') || 'Organizer';

      // Get ID token for backend
      const idToken = await user.getIdToken();

      // Create user profile on backend
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          company: 'Google Sign-In User',
          phone: '',
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Google authentication failed');
      }

      setSuccess(`Welcome ${firstName}! Successfully authenticated with Google.`);
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google authentication failed. Please try again.';
      setError(message);
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl">
        <div className="grid md:grid-cols-2 gap-8 items-start">
          {/* Animation Section */}
          <div className="hidden md:flex justify-center items-center min-h-[600px]">
            <div className="w-full max-w-sm">
              {loginAnimation && (
                <Lottie 
                  animationData={loginAnimation}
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
                <h1 className="text-3xl font-bold text-gray-900">Create Account</h1>
                <p className="text-gray-600">Become an EventAST organizer</p>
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
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={googleLoading || loading}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed mb-6"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  {googleLoading ? 'Signing up...' : 'Continue with Google'}
                </button>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex-1 h-px bg-gray-200"></div>
                  <span className="text-sm text-gray-500">Or sign up with email</span>
                  <div className="flex-1 h-px bg-gray-200"></div>
                </div>

                <form onSubmit={handleSignUp} className="space-y-5 max-h-[500px] overflow-y-auto pr-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="signup-firstName" className="block text-sm font-semibold text-gray-700 mb-2">First Name *</label>
                      <input
                        id="signup-firstName"
                        type="text"
                        name="firstName"
                        value={signupData.firstName}
                        onChange={handleSignupChange}
                        placeholder="John"
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-lastName" className="block text-sm font-semibold text-gray-700 mb-2">Last Name *</label>
                      <input
                        id="signup-lastName"
                        type="text"
                        name="lastName"
                        value={signupData.lastName}
                        onChange={handleSignupChange}
                        placeholder="Doe"
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-email" className="block text-sm font-semibold text-gray-700 mb-2">Email Address *</label>
                    <input
                      id="signup-email"
                      type="email"
                      name="email"
                      value={signupData.email}
                      onChange={handleSignupChange}
                      placeholder="john@example.com"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-company" className="block text-sm font-semibold text-gray-700 mb-2">Organization / Company Name *</label>
                    <input
                      id="signup-company"
                      type="text"
                      name="company"
                      value={signupData.company}
                      onChange={handleSignupChange}
                      placeholder="Your company or organization"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-phone" className="block text-sm font-semibold text-gray-700 mb-2">Phone Number <span className="text-gray-400 font-normal">(optional)</span></label>
                    <input
                      id="signup-phone"
                      type="tel"
                      name="phone"
                      value={signupData.phone}
                      onChange={handleSignupChange}
                      placeholder="+254 712 345 678"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-password" className="block text-sm font-semibold text-gray-700 mb-2">Password *</label>
                    <input
                      id="signup-password"
                      type="password"
                      name="password"
                      value={signupData.password}
                      onChange={handleSignupChange}
                      placeholder="Create a strong password"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                      required
                    />
                    
                    {signupData.password && (
                      <div className="mt-2 space-y-2">
                        <div className="flex gap-1">
                          {['weak', 'fair', 'good', 'strong'].map((level) => (
                            <div
                              key={level}
                              className={`flex-1 h-1 rounded-full transition ${
                                passwordStrength === level || 
                                (passwordStrength === 'strong' && level !== 'weak' && level !== 'fair') ||
                                (passwordStrength === 'good' && (level === 'good' || level === 'strong')) ||
                                (passwordStrength === 'fair' && (level === 'weak' || level === 'fair'))
                                  ? getStrengthColor(passwordStrength)
                                  : 'bg-gray-200'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-gray-600">
                          Strength: <span className="font-semibold capitalize">{passwordStrength || 'none'}</span>
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="signup-confirmPassword" className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password *</label>
                    <input
                      id="signup-confirmPassword"
                      type="password"
                      name="confirmPassword"
                      value={signupData.confirmPassword}
                      onChange={handleSignupChange}
                      placeholder="Re-enter your password"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                      required
                    />
                  </div>

                  <div className="flex items-start gap-3">
                    <input
                      id="signup-agreeTerms"
                      type="checkbox"
                      name="agreeTerms"
                      checked={signupData.agreeTerms}
                      onChange={handleSignupChange}
                      className="mt-1 w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                      required
                    />
                    <label htmlFor="signup-agreeTerms" className="text-sm text-gray-600">
                      I agree to the{' '}
                      <Link href="#" className="text-emerald-600 hover:underline font-semibold">
                        Terms of Service
                      </Link>
                      {' '}and{' '}
                      <Link href="#" className="text-emerald-600 hover:underline font-semibold">
                        Privacy Policy
                      </Link>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || googleLoading}
                    className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white py-3 rounded-xl font-semibold hover:opacity-95 transition disabled:opacity-60 disabled:cursor-not-allowed mt-6"
                  >
                    {loading ? 'Creating account...' : 'Create Account'}
                  </button>
                </form>

                <p className="text-center text-sm text-gray-600 mt-6">
                  Already have an account?{' '}
                  <Link
                    href="/auth/signin"
                    className="text-emerald-600 hover:underline font-semibold"
                  >
                    Sign in here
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
