export default function Footer() {
  return (
    <footer className="mt-16 bg-emerald-900 text-white">
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <h4 className="text-lg font-semibold mb-3">About Us</h4>
          <p className="text-sm text-emerald-100/90">Your go-to platform for discovering and booking amazing events around the world.</p>
        </div>

        <div>
          <h4 className="text-lg font-semibold mb-3">Quick Links</h4>
          <ul className="space-y-2 text-sm text-emerald-100">
            <li><a href="#" className="hover:underline">Home</a></li>
            <li><a href="#" className="hover:underline">Browse Events</a></li>
            <li><a href="#" className="hover:underline">Creators</a></li>
            <li><a href="/about" className="hover:underline">About Us</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-lg font-semibold mb-3">Categories</h4>
          <ul className="space-y-2 text-sm text-emerald-100">
            <li><a href="#" className="hover:underline">Music</a></li>
            <li><a href="#" className="hover:underline">Technology</a></li>
            <li><a href="#" className="hover:underline">Sports</a></li>
            <li><a href="#" className="hover:underline">Arts &amp; Theatre</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-lg font-semibold mb-3">Connect</h4>
          <ul className="space-y-2 text-sm text-emerald-100">
            <li><a href="#" className="hover:underline">Contact Us</a></li>
            <li><a href="#" className="hover:underline">Terms of Service</a></li>
            <li><a href="#" className="hover:underline">Privacy Policy</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-emerald-800/60">
        <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-emerald-100/90 text-center">
          <div>© 2025 EventAST — All rights reserved.</div>
          <div className="mt-1">Developed and Managed by AsolaSMART-Tech Inc</div>
        </div>
      </div>
    </footer>
  );
}
