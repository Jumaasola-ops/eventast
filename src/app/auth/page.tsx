"use client";
import Link from 'next/link';

export default function AuthChoicePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">EventAST</h1>
          <p className="text-xl text-gray-600">Create and manage amazing events</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Sign Up Card */}
          <Link href="/auth/signup" className="block">
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition transform hover:scale-105">
              <div className="bg-gradient-to-r from-emerald-600 to-green-600 p-8 text-white">
                <h2 className="text-2xl font-bold mb-2">New Organizer?</h2>
                <p className="opacity-90">Create an account to start hosting events</p>
              </div>
              <div className="p-8 space-y-4">
                <ul className="space-y-3 text-sm text-gray-600 mb-6">
                  <li className="flex items-center gap-3">
                    <span className="text-emerald-600 font-bold">✓</span>
                    Create and manage events
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="text-emerald-600 font-bold">✓</span>
                    Track bookings and payments
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="text-emerald-600 font-bold">✓</span>
                    View analytics and insights
                  </li>
                </ul>
                <button className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white py-3 rounded-xl font-semibold hover:opacity-95 transition">
                  Create Account →
                </button>
              </div>
            </div>
          </Link>

          {/* Sign In Card */}
          <Link href="/auth/signin" className="block">
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition transform hover:scale-105">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-white">
                <h2 className="text-2xl font-bold mb-2">Already a Member?</h2>
                <p className="opacity-90">Sign in to your organizer account</p>
              </div>
              <div className="p-8 space-y-4">
                <ul className="space-y-3 text-sm text-gray-600 mb-6">
                  <li className="flex items-center gap-3">
                    <span className="text-blue-600 font-bold">✓</span>
                    Access your dashboard
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="text-blue-600 font-bold">✓</span>
                    Manage existing events
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="text-blue-600 font-bold">✓</span>
                    View event performance
                  </li>
                </ul>
                <button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl font-semibold hover:opacity-95 transition">
                  Sign In →
                </button>
              </div>
            </div>
          </Link>
        </div>

        <p className="text-center text-sm text-gray-500 mt-8">
          Protected by reCAPTCHA and subject to the EventAST{' '}
          <Link href="#" className="hover:underline">Privacy Policy</Link>
          {' '}and{' '}
          <Link href="#" className="hover:underline">Terms of Service</Link>
        </p>
      </div>
    </div>
  );
}
