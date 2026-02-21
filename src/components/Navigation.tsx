"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { X, User, Calendar, Home, Info, Heart } from "lucide-react";

// Custom hamburger icon with different line lengths
function CustomHamburgerIcon({ isOpen }: { isOpen: boolean }) {
  if (isOpen) return null;
  return (
    <svg className="block h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      {/* Upper line - shorter */}
      <line x1="6" y1="6" x2="16" y2="6" strokeWidth="2" strokeLinecap="round" />
      {/* Middle line - short */}
      <line x1="6" y1="12" x2="14" y2="12" strokeWidth="2" strokeLinecap="round" />
      {/* Lower line - full length */}
      <line x1="6" y1="18" x2="18" y2="18" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  // Hide navigation on admin pages, auth pages, and scan pages
  if (pathname.startsWith("/admin") || pathname.startsWith("/login/admin") || pathname.includes("/scan")) {
    return null;
  }

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const closeMenu = () => setIsMenuOpen(false);

  const navigationItems = [
    { name: "Home", href: "/", icon: Home },
    { name: "Events", href: "/events", icon: Calendar },
    { name: "About", href: "/about", icon: Info },
    { name: "Fundraise", href: "/fundraise", icon: Heart, requiresAuth: true },
    { name: "Book Now", href: "/book", icon: Calendar, requiresAuth: true },
    { name: "Dashboard", href: "/dashboard", icon: User, requiresAuth: true },
  ];

  return (
    <nav className="bg-white/95 backdrop-blur-xl shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/" className="flex items-center space-x-2" onClick={closeMenu}>
              <Image
                src="/EventAST.png"
                alt="EventAST logo"
                width={90}
                height={90}
                className="rounded-md object-contain"
                priority
                onError={(e) => {
                  console.error('Logo failed to load:', e);
                  // Fallback to text if image fails
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-8">
              {navigationItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="text-gray-700 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 flex items-center space-x-1"
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Desktop Auth Button */}
          <div className="hidden md:flex items-center">
            <Link href="/sign-in" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-lime-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all hover:shadow-xl hover:-translate-y-0.5">
              <User className="w-4 h-4" />
              My Account
            </Link>
          </div>

          {/* Mobile menu and auth button */}
          <div className="md:hidden flex items-center gap-2">
            {/* Mobile circular profile button */}
            <Link
              href="/sign-in"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-emerald-600 to-lime-500 text-white shadow-lg shadow-emerald-500/30 hover:shadow-xl transition-all"
            >
              <User className="w-5 h-5" />
            </Link>
            
            {/* Mobile menu button */}
            <button
              onClick={toggleMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-emerald-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500 transition-colors duration-200"
              aria-expanded="false"
            >
              <span className="sr-only">Open main menu</span>
              {isMenuOpen ? (
                <X className="block h-6 w-6" aria-hidden="true" />
              ) : (
                <CustomHamburgerIcon isOpen={isMenuOpen} />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu - Overlay */}
      <div className={`fixed inset-0 top-16 md:hidden z-40 transition-all duration-700 ease-out ${isMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/20 transition-opacity duration-700" onClick={closeMenu}></div>
        
        {/* Menu Panel */}
        <div className={`absolute top-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-b border-gray-200 transform transition-all duration-700 ease-out ${isMenuOpen ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navigationItems.map((item, index) => (
              <Link
                key={item.name}
                href={item.href}
                className={`text-gray-700 hover:text-emerald-600 hover:bg-gray-50 block px-3 py-2 rounded-md text-base font-medium transition-all duration-500 ease-out flex items-center space-x-3 ${isMenuOpen ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'}`}
                style={{
                  transitionDelay: isMenuOpen ? `${100 + index * 50}ms` : '0ms'
                }}
                onClick={closeMenu}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
