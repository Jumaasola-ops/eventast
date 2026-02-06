import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navigation from "../components/Navigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EventAST - Discover, Book & Attend Amazing Events Worldwide",
  description: "EventAST is the ultimate event discovery and booking platform. Browse thousands of concerts, conferences, workshops, festivals, and more. Book tickets instantly and never miss an event. Search by location, category, or date.",
  keywords: ["events", "event booking", "ticket booking", "concerts", "conferences", "workshops", "festivals", "live events", "event discovery", "entertainment"],
  authors: [{ name: "EventAST Team" }],
  creator: "EventAST",
  publisher: "EventAST",
  applicationName: "EventAST",
  
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  // Open Graph for social media sharing
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://eventast.co.ke",
    siteName: "EventAST",
    title: "EventAST - Discover, Book & Attend Amazing Events Worldwide",
    description: "Browse thousands of concerts, conferences, workshops, festivals, and more. Book tickets instantly with EventAST - the ultimate event discovery platform.",
    images: [
      {
        url: "https://eventast.co.ke/og-image.png",
        width: 1200,
        height: 630,
        alt: "EventAST - Event Discovery & Booking Platform",
      },
    ],
  },

  // Twitter Card optimization
  twitter: {
    card: "summary_large_image",
    title: "EventAST - Discover Amazing Events",
    description: "Book tickets to concerts, conferences, workshops, and festivals worldwide.",
    creator: "@EventAST",
    images: ["https://eventast.co.ke/og-image.png"],
  },

  // Robots and indexing
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
    },
  },

  // Canonical URL
  alternates: {
    canonical: "https://eventast.co.ke",
  },

  // Verification
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Organization schema for SEO
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "EventAST",
    alternateName: "Event AST",
    url: "https://eventast.co.ke",
    logo: "https://eventast.co.ke/logo.png",
    description: "The ultimate event discovery and booking platform for concerts, conferences, workshops, and festivals worldwide.",
    sameAs: [
      "https://www.facebook.com/eventast",
      "https://twitter.com/eventast",
      "https://www.instagram.com/eventast",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Support",
      email: "support@eventast.co.ke",
      telephone: "+254-707907000",
      areaServed: "KE",
      availableLanguage: ["English"],
    },
  };

  // Website schema for SEO
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "EventAST",
    url: "https://eventast.co.ke",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: "https://eventast.co.ke/search?q={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en">
      <head>
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        
        {/* Additional SEO Meta Tags */}
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        
        {/* Performance & Loading hints */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Navigation />
        {children}
      </body>
    </html>
  );
}
