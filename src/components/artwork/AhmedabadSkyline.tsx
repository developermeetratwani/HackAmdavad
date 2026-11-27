'use client';

import React, { useId, useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

interface AhmedabadSkylineProps {
  className?: string;
  scrollAnimate?: boolean;
}

/**
 * Full Ahmedabad heritage cityscape combining landmarks from the Hacks Amdavad
 * identity: Twin Minarets (Jhulta Minar), Bhadra Fort & Teen Darwaza, Pol
 * architecture, Sabarmati Ashram, Atal Bridge, Patang Hotel revolving tower,
 * Kankaria Lakefront wheel, Adalaj Stepwell, Sabarmati Riverfront, and
 * animated Uttarayan kites.
 */
export const AhmedabadSkyline: React.FC<AhmedabadSkylineProps> = ({
  className = 'w-full h-auto',
  scrollAnimate = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const cityY = useTransform(scrollYProgress, [0, 1], scrollAnimate ? [28, -52] : [0, 0]);
  const kiteY = useTransform(scrollYProgress, [0, 1], scrollAnimate ? [36, -85] : [0, 0]);
  const sunScale = useTransform(scrollYProgress, [0, 0.5, 1], scrollAnimate ? [0.94, 1.08, 1] : [1, 1, 1]);

  return (
    <div ref={containerRef} className={`relative w-full overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 1440 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block"
        aria-label="Animated Ahmedabad Heritage Cityscape featuring Patang Hotel, Atal Bridge, Twin Minarets, Teen Darwaza, and Sabarmati Riverfront"
      >
        <defs>
          <linearGradient id={`skyGlow-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF9F0" stopOpacity="0" />
            <stop offset="60%" stopColor="#FFEDD5" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#E8D5B5" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id={`riverGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#D4A853" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#F97316" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id={`patangGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#D4A853" />
          </linearGradient>
        </defs>

        {/* Background Skyline Wash */}
        <rect x="0" y="130" width="1440" height="190" fill={`url(#skyGlow-${uid})`} />

        {/* Warm Heritage Sun */}
        <motion.circle
          cx="720"
          cy="155"
          r="92"
          fill="#FFEDD5"
          stroke="#D4A853"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          style={{ scale: sunScale, transformOrigin: '720px 155px' }}
        />

        {/* Uttarayan Kites rising dynamically on scroll */}
        <motion.g style={{ y: kiteY }}>
          <g className="animate-kite-drift">
            <polygon
              points="210,56 228,74 210,94 192,74"
              fill="#F97316"
              stroke="#171717"
              strokeWidth="1.1"
            />
            <polygon points="210,94 217,104 203,104" fill="#D4A853" />
            <path
              d="M210 104 Q194 134 208 164"
              stroke="#D4A853"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          </g>

          <g
            className="animate-kite-drift"
            style={{ animationDelay: '1.4s', animationDuration: '8s' }}
          >
            <polygon
              points="1195,46 1214,65 1195,86 1176,65"
              fill="#D4A853"
              stroke="#171717"
              strokeWidth="1.1"
            />
            <polygon points="1195,86 1202,96 1188,96" fill="#F97316" />
            <path
              d="M1195 96 Q1212 130 1197 162"
              stroke="#F97316"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          </g>

          <g
            className="animate-kite-drift"
            style={{ animationDelay: '0.7s', animationDuration: '6.5s' }}
          >
            <polygon
              points="965,78 978,91 965,106 952,91"
              fill="#FB923C"
              stroke="#171717"
              strokeWidth="0.9"
            />
            <polygon points="965,106 970,114 960,114" fill="#D4A853" />
          </g>
        </motion.g>

        {/* Cityscape Layer with Smooth Scroll Parallax */}
        <motion.g style={{ y: cityY }}>
          {/* Bhadra Fort & Teen Darwaza Triple Arch */}
          <g fill="#E8D5B5" stroke="#D4A853" strokeWidth="1.5">
            <rect x="28" y="182" width="115" height="86" />
            <path d="M28 182 L40 168 L52 182 L64 168 L76 182 L88 168 L100 182 L112 168 L124 182 L136 168 L143 182" />
            <rect x="150" y="188" width="146" height="80" />
            <path
              d="M164 268 V228 C164 214, 188 214, 188 228 V268 Z"
              fill="#FFF9F0"
            />
            <path
              d="M206 268 V218 C206 200, 240 200, 240 218 V268 Z"
              fill="#FFF9F0"
            />
            <path
              d="M258 268 V228 C258 214, 282 214, 282 228 V268 Z"
              fill="#FFF9F0"
            />
          </g>

          {/* Jhulta Minar / Twin Heritage Minarets */}
          <g fill="#FFF9F0" stroke="#F97316" strokeWidth="1.5">
            {/* Left Minaret */}
            <rect x="314" y="128" width="22" height="140" fill="#FFEDD5" />
            <rect x="310" y="160" width="30" height="6" fill="#D4A853" />
            <rect x="310" y="196" width="30" height="6" fill="#D4A853" />
            <path d="M314 128 C314 112, 336 112, 336 128 Z" fill="#F97316" />
            <line x1="325" y1="104" x2="325" y2="115" stroke="#D4A853" strokeWidth="2" />

            {/* Right Minaret */}
            <rect x="356" y="138" width="22" height="130" fill="#FFEDD5" />
            <rect x="352" y="168" width="30" height="6" fill="#D4A853" />
            <rect x="352" y="202" width="30" height="6" fill="#D4A853" />
            <path d="M356 138 C356 122, 378 122, 378 138 Z" fill="#F97316" />
            <line x1="367" y1="114" x2="367" y2="125" stroke="#D4A853" strokeWidth="2" />
          </g>

          {/* Historic Pol Architecture & Sabarmati Ashram */}
          <g fill="#FFF9F0" stroke="#D4A853" strokeWidth="1.4">
            <rect x="394" y="196" width="56" height="72" />
            <polygon points="389,196 422,172 455,196" fill="#E8D5B5" />
            <rect x="410" y="210" width="24" height="20" fill="#FFEDD5" />

            {/* Sabarmati Ashram (Hriday Kunj) */}
            <polygon points="464,230 518,200 572,230" fill="#E8D5B5" />
            <rect x="474" y="230" width="88" height="38" />
            <line x1="496" y1="230" x2="496" y2="268" />
            <line x1="518" y1="230" x2="518" y2="268" />
            <line x1="540" y1="230" x2="540" y2="268" />
          </g>

          {/* Centerpiece: Atal Bridge Sweeping Steel Arches */}
          <g>
            <path
              d="M578 268 Q715 152 852 268"
              stroke="#F97316"
              strokeWidth="4.5"
              fill="none"
            />
            <path
              d="M604 268 Q715 178 826 268"
              stroke="#D4A853"
              strokeWidth="2.8"
              fill="none"
            />
            <g stroke="#171717" strokeWidth="1" opacity="0.35">
              <line x1="640" y1="224" x2="640" y2="268" />
              <line x1="678" y1="204" x2="678" y2="268" />
              <line x1="715" y1="196" x2="715" y2="268" />
              <line x1="752" y1="204" x2="752" y2="268" />
              <line x1="790" y1="224" x2="790" y2="268" />
            </g>
          </g>

          {/* Iconic Patang Hotel Revolving Tower (Right-of-center) */}
          <g>
            {/* Support Shaft */}
            <rect
              x="896"
              y="156"
              width="28"
              height="112"
              fill="#E8D5B5"
              stroke="#D4A853"
              strokeWidth="1.5"
            />
            <line x1="905" y1="156" x2="905" y2="268" stroke="#D4A853" strokeWidth="1" />
            <line x1="915" y1="156" x2="915" y2="268" stroke="#D4A853" strokeWidth="1" />
            {/* Revolving Saucer Restaurant Disc */}
            <ellipse
              cx="910"
              cy="144"
              rx="48"
              ry="16"
              fill={`url(#patangGrad-${uid})`}
              stroke="#171717"
              strokeWidth="1.4"
            />
            <ellipse
              cx="910"
              cy="139"
              rx="38"
              ry="9"
              fill="#FFF9F0"
              stroke="#D4A853"
              strokeWidth="1.2"
            />
            {/* Top Finial Spire */}
            <path d="M890 132 L910 110 L930 132 Z" fill="#F97316" stroke="#171717" strokeWidth="1.2" />
            <line x1="910" y1="96" x2="910" y2="110" stroke="#F97316" strokeWidth="2" />
          </g>

          {/* Modern Ahmedabad Skyline Towers */}
          <g fill="#FFF9F0" stroke="#D4A853" strokeWidth="1.4">
            <rect x="974" y="176" width="44" height="92" />
            <rect x="1018" y="148" width="52" height="120" fill="#FFEDD5" />
            <rect x="1070" y="166" width="46" height="102" />
            <rect x="1116" y="138" width="54" height="130" fill="#E8D5B5" />
            <line x1="1143" y1="116" x2="1143" y2="138" stroke="#F97316" strokeWidth="2" />
          </g>

          {/* Kankaria Lakefront Ferris Wheel */}
          <g stroke="#F97316" strokeWidth="1.6" fill="none">
            <circle cx="1240" cy="198" r="42" stroke="#D4A853" strokeWidth="2.2" />
            <circle cx="1240" cy="198" r="10" stroke="#F97316" />
            <line x1="1240" y1="156" x2="1240" y2="240" opacity="0.5" />
            <line x1="1198" y1="198" x2="1282" y2="198" opacity="0.5" />
            <line x1="1210" y1="168" x2="1270" y2="228" opacity="0.5" />
            <line x1="1270" y1="168" x2="1210" y2="228" opacity="0.5" />
            <line x1="1216" y1="268" x2="1240" y2="198" stroke="#171717" strokeWidth="2" />
            <line x1="1264" y1="268" x2="1240" y2="198" stroke="#171717" strokeWidth="2" />
          </g>

          {/* Adalaj Stepwell Tiered Steps on Far Right */}
          <g fill="#E8D5B5" stroke="#D4A853" strokeWidth="1.4">
            <rect x="1302" y="210" width="114" height="58" />
            <rect x="1316" y="224" width="86" height="44" fill="#FFEDD5" />
            <rect x="1330" y="238" width="58" height="30" fill="#FFF9F0" />
          </g>
        </motion.g>

        {/* Sabarmati Riverfront Promenade & Flowing Water */}
        <rect x="0" y="268" width="1440" height="10" fill="#171717" opacity="0.88" />
        <rect x="0" y="278" width="1440" height="82" fill={`url(#riverGrad-${uid})`} />
        <motion.path
          d="M0 302 Q180 292 360 302 T720 302 T1080 302 T1440 302"
          stroke="#F97316"
          strokeWidth="2.2"
          strokeOpacity="0.5"
          fill="none"
          animate={{ x: [0, -30, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M0 326 Q180 316 360 326 T720 326 T1080 326 T1440 326"
          stroke="#D4A853"
          strokeWidth="1.6"
          strokeOpacity="0.6"
          fill="none"
          animate={{ x: [0, 30, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </div>
  );
};
