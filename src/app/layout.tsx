import './globals.css';

import type { Metadata } from 'next';
import Script from 'next/script';

import HOC from '@/components/hoc/hoc';
import { metaDataObject } from '@/config/seo';
import {
  allura,
  avertaStd,
  cabinSketch,
  grutchShaded,
  museo,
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light" />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs.txt Summary"
          href="/llms.txt"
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
        className={` ${avertaStd.variable} ${grutchShaded.variable} ${museo.variable} ${sketchBlock.variable} ${wcRoughTrad.variable} ${cabinSketch.variable} ${allura.variable} antialiased`}
      >
        <HOC>{children}</HOC>
      </body>
    </html>
  );
}
