import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono, Tiro_Devanagari_Sanskrit } from "next/font/google";
import "./globals.css";
import { company } from "@/data/site";
import { getSettings, getTexts } from "@/server/store";
import { textOf } from "@/lib/texts";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

// For the Sanskrit motto under the vision headline.
const tiro = Tiro_Devanagari_Sanskrit({
  weight: "400",
  subsets: ["devanagari"],
  variable: "--font-tiro",
  display: "swap",
});

/** The icons: the shield that ships with the site, or whatever was uploaded in Admin → Settings. */
async function icons(): Promise<Metadata["icons"]> {
  const custom = (await getSettings()).favicon;
  if (custom) return { icon: custom, shortcut: custom, apple: custom };
  return {
    icon: [
      { url: "/icons/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/icons/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icons/favicon.ico",
    apple: [{ url: "/icons/apple-icon.png", sizes: "180x180", type: "image/png" }],
  };
}

export async function generateMetadata(): Promise<Metadata> {
  // The home page's search title and description can be edited in Admin → Page text.
  const texts = await getTexts();
  const title = textOf(texts, "seo.title");
  const description = textOf(texts, "seo.description");
  return {
    ...metadata,
    title: { ...(metadata.title as { template: string }), default: title },
    description,
    openGraph: { ...metadata.openGraph, title: title.split("|")[0].trim() || company.name, description, siteName: company.name, type: "website", locale: "en_IN" },
    twitter: { card: "summary_large_image", title, description, images: ["/logo.jpg"] },
    icons: await icons(),
  };
}

const metadata: Metadata = {
  // Used to build absolute URLs for social previews. Change if the site is hosted on another domain.
  metadataBase: new URL("https://www.goldenpearldefensesystems.com"),
  title: {
    default: `${company.name} | ${company.tagline}`,
    template: `%s | ${company.name}`,
  },
  description:
    "Golden Pearl Defense Systems designs and manufactures drones, counter-drone interceptors and the flight-critical electronics that power them.",
  openGraph: {
    title: company.name,
    description: company.tagline,
    images: ["/logo.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#070708" },
  ],
};

const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("gp-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

/** Shared shell. The public site and the admin panel each add their own chrome in a nested layout. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${archivo.variable} ${jetbrains.variable} ${tiro.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before the first paint, so the page never flashes the wrong one. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
