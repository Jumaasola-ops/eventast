import { Metadata } from "next";

export const baseMetadata: Metadata = {
  applicationName: "EventAST",
  keywords: [
    "events",
    "event booking",
    "ticket booking",
    "concerts",
    "conferences",
    "workshops",
    "festivals",
    "live events",
    "event discovery",
    "entertainment",
    "events near me",
  ],
  authors: [{ name: "EventAST Team", url: "https://eventast.com" }],
  creator: "EventAST",
  publisher: "EventAST",
  category: "Entertainment",
  classification: "Event Discovery and Booking Platform",
};

export function generateMetadataWithDefaults(
  title: string,
  description: string,
  imageUrl: string = "https://eventast.com/og-image.png",
  url: string = "https://eventast.com"
): Metadata {
  return {
    ...baseMetadata,
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url,
      siteName: "EventAST",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: "@EventAST",
      images: [imageUrl],
    },
    alternates: {
      canonical: url,
    },
  };
}
