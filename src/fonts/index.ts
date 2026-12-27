import { Allura, Cabin_Sketch } from 'next/font/google';
import localFont from 'next/font/local';

export const avertaStd = localFont({
  src: [
    {
      path: './averta-std/AvertaStd-Regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: './averta-std/AvertaStd-RegularItalic.woff2',
      weight: '400',
      style: 'italic',
    },
    {
      path: './averta-std/AvertaStd-Semibold.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: './averta-std/AvertaStd-Bold.woff2',
      weight: '700',
      style: 'normal',
    },
    {
      path: './averta-std/AvertaStd-ExtraBold.woff2',
      weight: '800',
      style: 'normal',
    },
    {
      path: './averta-std/AvertaStd-Black.woff2',
      weight: '900',
      style: 'normal',
    },
  ],
  variable: '--font-averta-std',
  display: 'swap',
});

export const grutchShaded = localFont({
  src: './grutch-shaded/GrutchShaded.woff2',
  variable: '--font-grutch-shaded',
  display: 'swap',
});

export const museo = localFont({
  src: [
    {
      path: './museo/Museo100-Regular.otf',
      weight: '100',
      style: 'normal',
    },
    {
      path: './museo/Museo300-Regular.otf',
      weight: '300',
      style: 'normal',
    },
    {
      path: './museo/Museo500-Regular.otf',
      weight: '500',
      style: 'normal',
    },
    {
      path: './museo/Museo700-Regular.otf',
      weight: '700',
      style: 'normal',
    },
    {
      path: './museo/Museo900-Regular.otf',
      weight: '900',
      style: 'normal',
    },
  ],
  variable: '--font-museo',
  display: 'swap',
  preload: false,
});

export const sketchBlock = localFont({
  src: './sketch-block/Sketch_Block.woff2',
  variable: '--font-sketch-block',
  display: 'swap',
});

export const wcRoughTrad = localFont({
  src: [
    {
      path: './wc-rough-trad/WC_RoughTrad.woff2',
      weight: '400',
      style: 'normal',
    },
  ],
  variable: '--font-wc-rough-trad',
  display: 'swap',
  preload: false,
});

export const cabinSketch = Cabin_Sketch({
  subsets: ['latin'],
  variable: '--font-cabin-sketch',
  display: 'swap',
  weight: ['400', '700'],
  preload: false,
});

export const allura = Allura({
  subsets: ['latin'],
  variable: '--font-cursive-script',
  display: 'swap',
  weight: '400',
  preload: false,
});

export const fonts = {
  avertaStd,
  grutchShaded,
  museo,
  sketchBlock,
  wcRoughTrad,
  cabinSketch,
  allura,
};
