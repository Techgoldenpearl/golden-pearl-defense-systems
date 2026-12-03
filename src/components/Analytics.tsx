"use client";

import Script from "next/script";

/**
 * The Google Analytics tag, loaded after the page is interactive so it never delays the site. Rendered only
 * on the public site (not the admin panel) and only when a measurement ID is saved in Settings.
 *
 * Page views on navigation are counted by GA4's enhanced measurement (on by default for a web stream), so
 * nothing here sends them a second time.
 */
export default function Analytics({ id }: { id: string }) {
  if (!id) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`}
      </Script>
    </>
  );
}
