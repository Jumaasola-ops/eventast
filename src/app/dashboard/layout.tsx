import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Dashboard | EventAST - Manage Bookings & Tickets",
  description: "Manage your event bookings, view tickets, track orders, and organize your events on EventAST. Access your dashboard to see all your bookings in one place.",
  keywords: [
    "my bookings",
    "my tickets",
    "event dashboard",
    "booking management",
    "ticket management",
  ],
  openGraph: {
    title: "My Dashboard | EventAST",
    description: "Manage all your event bookings and tickets in one place.",
    type: "website",
    url: "https://eventast.co.ke/dashboard",
  },
  twitter: {
    card: "summary",
    title: "My Dashboard | EventAST",
    description: "Manage your event bookings and tickets.",
  },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
