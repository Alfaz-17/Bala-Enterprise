import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";
import GoogleAnalytics from "@/components/analytics/GoogleAnalytics";
import { SITE_URL } from "@/lib/site-config";
import { getSiteSettingsMap } from "@/lib/site-data.server";

export async function generateMetadata(): Promise<Metadata> {
  const settingsMap = await getSiteSettingsMap();
  const googleVerification = settingsMap.google_site_verification || "";
  const bingVerification = settingsMap.bing_site_verification || "";

  const verification: Metadata['verification'] = {};
  if (googleVerification) {
    verification.google = googleVerification;
  }
  if (bingVerification) {
    verification.other = {
      'msvalidate.01': [bingVerification]
    };
  }

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: "Bala Enterprise | Cranes, Hoists & Winches in Bhavnagar",
      template: "%s | Bala Enterprise"
    },
    description: "GST certified manufacturer of cranes, hoists, winches, stackers, pallet trucks, and industrial lifting equipment for factories across Gujarat.",
    keywords: [
      "Bala Enterprise",
      "Bala Enterprises",
      "Bala Enterprise Bhavnagar",
      "Bala Enterprise Gujarat",
      "Bala Enterprise India",
      "Overhead Cranes Bhavnagar",
      "Wire Rope Hoists Gujarat",
      "Electric Winches Manufacturer",
      "Industrial Lifting Equipment Bhavnagar",
      "GST Certified Crane Manufacturer"
    ],
    icons: {
      icon: "/logo.png",
    },
    alternates: {
      canonical: "/",
    },
    verification,
    openGraph: {
      title: "Bala Enterprise | Cranes, Hoists & Winches in Bhavnagar",
      description: "GST certified manufacturer of cranes, hoists, winches, stackers, pallet trucks, and industrial lifting equipment for factories across Gujarat.",
      url: SITE_URL,
      siteName: "Bala Enterprise",
      images: [
        {
          url: "/logo.png",
          width: 800,
          height: 800,
          alt: "Bala Enterprise Logo",
        },
      ],
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settingsMap = await getSiteSettingsMap();
  const gaId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    settingsMap.ga4_measurement_id ||
    "";

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={cn("h-full", "antialiased", "font-sans")}
    >
      <body className="min-h-full flex flex-col">
        <GoogleAnalytics gaId={gaId} />
        {children}
      </body>
    </html>
  );
}
