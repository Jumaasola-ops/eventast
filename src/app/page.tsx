import { Metadata } from "next";
import Hero from "../components/Hero";
import Categories from "../components/Categories";
import UpcomingCarousel from "../components/UpcomingCarousel";
import Footer from "../components/Footer";

export const metadata: Metadata = {
  title: "EventAST - Find & Book Events Near You | Concerts, Conferences & More",
  description: "Discover thousands of events worldwide with EventAST. From concerts and conferences to workshops and festivals. Search, compare, and book tickets in seconds.",
  keywords: ["events near me", "event booking", "ticket booking", "concerts", "live events", "conferences", "workshops"],
  openGraph: {
    title: "EventAST - Find & Book Events Near You",
    description: "Discover thousands of events worldwide and book tickets instantly.",
    type: "website",
    url: "https://eventast.co.ke",
    images: [
      {
        url: "https://eventast.co.ke/og-home.png",
        width: 1200,
        height: 630,
        alt: "EventAST Homepage",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Find & Book Events with EventAST",
    description: "Discover thousands of events and book tickets instantly.",
  },
};

export default function Home() {
  return (
    <div className="font-sans min-h-screen bg-[--background] text-[--foreground]">
      <main className="mx-auto flex flex-col gap-8 sm:gap-12 lg:gap-16">
        <Hero />

        <UpcomingCarousel />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Categories />
        </div>
      </main>

      <Footer />
    </div>
  );
}
