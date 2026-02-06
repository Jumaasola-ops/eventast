import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About EventAST - Our Story & Mission",
  description: "Learn about EventAST's mission to revolutionize event discovery and booking. Founded by passionate event enthusiasts, we connect millions with unforgettable experiences.",
  keywords: ["about EventAST", "our story", "event platform", "ticket booking"],
  openGraph: {
    title: "About EventAST - Revolutionizing Event Discovery",
    description: "Learn how EventAST is changing the way people discover and book events.",
    type: "website",
    url: "https://eventast.co.ke/about",
    images: [
      {
        url: "https://eventast.co.ke/og-about.png",
        width: 1200,
        height: 630,
        alt: "About EventAST",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About EventAST",
    description: "Learn how we're revolutionizing event discovery.",
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
