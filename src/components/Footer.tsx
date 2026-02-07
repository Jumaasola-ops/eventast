import Link from "next/link";
import { Instagram, Facebook, Twitter, MapPin, Phone, Mail } from "lucide-react";

export default function Footer() {
  // Use a static year or hydration-safe approach
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="mt-16 bg-emerald-900 text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <h4 className="text-lg font-semibold mb-3">About Us</h4>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Your go-to platform for discovering and booking amazing events around the world.
            </p>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm text-emerald-100">
              <li><Link href="/" className="hover:underline transition-colors duration-200">Home</Link></li>
              <li><Link href="/events" className="hover:underline transition-colors duration-200">Browse Events</Link></li>
              <li><Link href="/events/create" className="hover:underline transition-colors duration-200">Creators</Link></li>
              <li><Link href="/about" className="hover:underline transition-colors duration-200">About Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-3">Categories</h4>
            <ul className="space-y-2 text-sm text-emerald-100">
              <li><Link href="/events?type=concert" className="hover:underline transition-colors duration-200">Music</Link></li>
              <li><Link href="/events?type=conference" className="hover:underline transition-colors duration-200">Technology</Link></li>
              <li><Link href="/events?type=sports" className="hover:underline transition-colors duration-200">Sports</Link></li>
              <li><Link href="/events?type=arts" className="hover:underline transition-colors duration-200">Arts &amp; Theatre</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-3">Contact &amp; Legal</h4>
            <ul className="space-y-3 text-sm text-emerald-100">
              <li className="pt-1 text-emerald-100/90 flex items-start gap-3">
                <MapPin size={16} className="mt-1" />
                <span className="leading-tight">Address: Nairobi, Kenya</span>
              </li>

              <li className="flex items-start gap-3">
                <Phone size={16} className="mt-1" />
                <a href="tel:+254740532260" className="hover:underline transition-colors duration-200">+254 740 532 260</a>
              </li>

              <li className="flex items-start gap-3">
                <Mail size={16} className="mt-1" />
                <a href="mailto:info@eventast.co.ke" className="hover:underline transition-colors duration-200 break-words">info@eventast.co.ke</a>
              </li>

              <li className="pt-1">
                <Link href="/terms" className="hover:underline transition-colors duration-200">Terms of Service</Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:underline transition-colors duration-200">Privacy Policy</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-emerald-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 text-sm text-emerald-100/90 flex flex-col items-center gap-4">
          <div className="text-center">
            <div>© {currentYear} EventAST — All rights reserved.</div>
            <div className="mt-1 text-xs sm:text-sm"><a href="https://asola-smarttech.vercel.app/" className="hover:underline transition-colors duration-200">Developed and Managed by AsolaSMART-Tech Inc</a></div>
          </div>
          <div className="flex items-center gap-4">
            <button aria-label="Instagram" className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
              <Instagram size={16} />
            </button>
            <button aria-label="Facebook" className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
              <Facebook size={16} />
            </button>
            <button aria-label="X" className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
              <Twitter size={16} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
