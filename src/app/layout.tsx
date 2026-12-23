import './globals.css';

import type { Metadata } from 'next';
import Script from 'next/script';

import HOC from '@/components/hoc/hoc';
import { metaDataObject } from '@/config/seo';
import {
  allura,
  avertaStd,
  grutchShaded,
  sketchBlock,
  wcRoughTrad,
} from '@/fonts';

export const metadata: Metadata = metaDataObject;

const gaMeasurementId = process.env.GOOGLE_ANALYTICS_MEASUREMENT_ID;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light" />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs.txt Summary"
          href="/llms.txt"
        />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs Full Reference"
          href="/llms-full.txt"
        />
        <link
          rel="sitemap"
          type="application/xml"
          title="Sitemap"
          href="/sitemap.xml"
        />
        {gaMeasurementId && (
          <>
            <Script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaMeasurementId}');
              `}
            </Script>
          </>
        )}
      </head>
      <body
        suppressHydrationWarning
        className={`${avertaStd.variable} ${grutchShaded.variable} ${sketchBlock.variable} ${wcRoughTrad.variable} ${allura.variable} antialiased`}
      >
        <HOC>{children}</HOC>
      </body>
    </html>
  );
}
