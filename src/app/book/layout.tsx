import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse & Book Events | EventAST - Tickets for Concerts, Conferences & More",
  description: "Browse thousands of upcoming events worldwide. Find concerts, conferences, workshops, festivals, and more. Book tickets instantly with secure payment options.",
  keywords: [
    "browse events",
    "book events",
    "event tickets",
    "upcoming events",
    "concerts",
    "conferences",
    "workshops",
    "festivals",
    "ticket booking",
  ],
  openGraph: {
    title: "Browse & Book Events | EventAST",
    description: "Discover and book tickets to thousands of events worldwide.",
    type: "website",
    url: "https://eventast.co.ke/book",
    images: [
      {
        url: "https://eventast.co.ke/og-events.png",
        width: 1200,
        height: 630,
        alt: "Browse Events on EventAST",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Browse & Book Events | EventAST",
    description: "Discover thousands of events and book tickets instantly.",
  },
};

export default function BookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
