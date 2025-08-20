"use client";
import SearchBar from "./SearchBar";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, SignUpButton } from "@clerk/nextjs";

export default function Hero() {
  return (
    <header className="w-full">
      <div className="w-full bg-gradient-to-b from-emerald-700 to-emerald-600 text-white py-16 sm:py-20 md:py-24 lg:py-28">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight">
              Explore a wide range of unforgettable occasions and experiences waiting for you.
            </h1>
            <p className="mt-4 sm:mt-6 text-sm sm:text-base md:text-lg opacity-90 max-w-3xl mx-auto">
              Get your tickets effortlessly for groundbreaking conferences, sensational concerts, and unforgettable adventures.
            </p>

            <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <SignedIn>
                <Link 
                  href="/events/create" 
                  className="w-full sm:w-auto px-6 py-3 sm:px-8 sm:py-4 rounded-lg bg-white/20 text-white font-semibold hover:bg-white/30 transition-colors duration-200 text-center"
                >
                  Create Event
                </Link>
              </SignedIn>
              <SignedOut>
                <SignInButton mode="modal" forceRedirectUrl="/events/create">
                  <button className="w-full sm:w-auto px-6 py-3 sm:px-8 sm:py-4 rounded-lg bg-white/20 text-white font-semibold hover:bg-white/30 transition-colors duration-200">
                    Create Event
                  </button>
                </SignInButton>
              </SignedOut>

              <SignedIn>
                <Link 
                  href="/book" 
                  className="w-full sm:w-auto px-6 py-3 sm:px-8 sm:py-4 rounded-lg bg-white/20 text-white font-semibold hover:bg-white/30 transition-colors duration-200 text-center"
                >
                  Book Now
                </Link>
              </SignedIn>
              <SignedOut>
                <SignInButton mode="modal" forceRedirectUrl="/book">
                  <button className="w-full sm:w-auto px-6 py-3 sm:px-8 sm:py-4 rounded-lg bg-white/20 text-white font-semibold hover:bg-white/30 transition-colors duration-200">
                    Book Now
                  </button>
                </SignInButton>
              </SignedOut>

              <SignedOut>
                <SignUpButton mode="modal">
                  <button className="w-full sm:w-auto px-6 py-3 sm:px-8 sm:py-4 rounded-lg bg-white text-emerald-700 font-semibold hover:bg-gray-100 transition-colors duration-200">
                    Sign Up
                  </button>
                </SignUpButton>
              </SignedOut>
            </div>

            <div className="mt-8 sm:mt-10">
              <SearchBar variant="hero" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
