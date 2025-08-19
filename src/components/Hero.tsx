"use client";
import SearchBar from "./SearchBar";
import Link from "next/link";
// import CreateNowButton from "./CreateNowButton";
import { SignedIn, SignedOut, SignInButton, SignUpButton } from "@clerk/nextjs";

export default function Hero() {
  return (
    <header className="w-full">
      <div className="w-full bg-gradient-to-b from-emerald-700 to-emerald-600 text-white py-20 sm:py-28">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold">Explore a wide range of unforgettable occasions and experiences waiting for you.</h1>
          <p className="mt-4 text-sm sm:text-base opacity-90">Get your tickets effortlessly for groundbreaking conferences, sensational concerts, and unforgettable adventures.</p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <SignedIn>
              <Link href="/events/create" className="px-5 py-3 rounded-lg bg-white/20 text-white font-semibold">Create Event</Link>
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal" forceRedirectUrl="/events/create">
                <button className="px-5 py-3 rounded-lg bg-white/20 text-white font-semibold">Create Event</button>
              </SignInButton>
            </SignedOut>

            <SignedIn>
              <Link href="/book" className="px-5 py-3 rounded-lg bg-white/20 text-white font-semibold">Book Now</Link>
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal" forceRedirectUrl="/book">
                <button className="px-5 py-3 rounded-lg bg-white/20 text-white font-semibold">Book Now</button>
              </SignInButton>
            </SignedOut>

            <SignedOut>
              <SignUpButton mode="modal">
                <button className="px-5 py-3 rounded-lg bg-white text-emerald-700 font-semibold">Sign Up</button>
              </SignUpButton>
            </SignedOut>
          </div>

          <div className="mt-10">
            <SearchBar variant="hero" />
          </div>
          </div>
        </div>
      </div>
    </header>
  );
}
