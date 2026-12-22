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

// Minimal synchronous FOUC-prevention script: keeps <meta name="color-scheme">
// and <html class="dark"> in sync before first paint.
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('color-scheme');if(!s){var l=localStorage.getItem('ah-theme');if(l==='dark'||l==='light'){s=l;localStorage.setItem('color-scheme',l);localStorage.removeItem('ah-theme');}}var m=document.querySelector('meta[name="color-scheme"]');if(m){m.setAttribute('content',s==='dark'||s==='light'?s:'light dark');}var sysDark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;var isDark=s==='dark'||(s!=='light'&&sysDark);document.documentElement.classList.toggle('dark',isDark);document.documentElement.classList.toggle('light',s==='light');}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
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
