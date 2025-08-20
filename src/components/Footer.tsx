import Link from "next/link";

export default function Footer() {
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
            <h4 className="text-lg font-semibold mb-3">Connect</h4>
            <ul className="space-y-2 text-sm text-emerald-100">
              <li><Link href="/contact" className="hover:underline transition-colors duration-200">Contact Us</Link></li>
              <li><Link href="/terms" className="hover:underline transition-colors duration-200">Terms of Service</Link></li>
              <li><Link href="/privacy" className="hover:underline transition-colors duration-200">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-emerald-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 text-sm text-emerald-100/90 text-center">
          <div>© 2025 EventAST — All rights reserved.</div>
          <div className="mt-1 text-xs sm:text-sm">Developed and Managed by AsolaSMART-Tech Inc</div>
        </div>
      </div>
    </footer>
  );
}
