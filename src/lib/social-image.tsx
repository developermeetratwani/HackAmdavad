import { ImageResponse } from 'next/og';
import { EVENT_CONFIG } from '@/config/event';

export const SOCIAL_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

export function renderSocialImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#FFF9F0',
        padding: '56px 64px',
        border: '12px solid #D4A853',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '10px 22px',
            borderRadius: '9999px',
            backgroundColor: '#FFEDD5',
            border: '2px solid #F97316',
            color: '#C2410C',
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.12em',
          }}
        >
          HYBRID HACKATHON • AHMEDABAD, GUJARAT
        </div>
        <div
          style={{
            display: 'flex',
            color: '#524A40',
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          amdavadhacks.com
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          style={{
            display: 'flex',
            fontSize: 78,
            fontWeight: 900,
            lineHeight: 1.05,
            color: '#171717',
            letterSpacing: '-0.02em',
          }}
        >
          <span style={{ color: '#F97316', marginRight: 20 }}>AMDAVAD</span>
          <span>HACKS 2027</span>
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 34,
            fontWeight: 600,
            color: '#524A40',
          }}
        >
          {EVENT_CONFIG.tagline} {EVENT_CONFIG.secondaryTagline}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: 24,
          borderTop: '2px solid #E8D5B5',
        }}
      >
        <div
          style={{
            display: 'flex',
            padding: '14px 28px',
            borderRadius: '9999px',
            backgroundColor: '#F97316',
            color: '#FFFFFF',
            fontSize: 26,
            fontWeight: 800,
          }}
        >
          Prizes Worth Up to INR 15+ Lakhs
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 24,
            fontWeight: 600,
            color: '#171717',
          }}
        >
          Online Qualifier + Onsite Grand Finale • 8 Tracks
        </div>
      </div>
    </div>,
    SOCIAL_IMAGE_SIZE
  );
}
