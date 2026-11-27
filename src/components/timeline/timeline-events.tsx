import React, { useEffect, useState } from 'react';

import { timelineData } from '@/config/timeline';
import { cn } from '@/lib/utils';

import Typography from '../Typography';
import Event from './events';

function TimelineEvents() {
  const [isLgScreen, setIsLgScreen] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsLgScreen(window.innerWidth >= 864);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  return (
    <div className="relative mx-5 sm:mx-20">
      <div className="flex flex-col items-center justify-center lg:h-[15vw] mb-10 md:mb-0">
        <Typography.H1 className="font-wc-rough-trad font-normal leading-none text-[clamp(3.2rem,5vw,5.5rem)] text-[#F97316]">
          TIMELINE
        </Typography.H1>
        <p className="font-averta-std text-sm sm:text-base text-[#524a40] mt-2 text-center">
          Key milestones for Hacks Amdavad 2027 — Dates Coming Soon
        </p>
      </div>

      <div
        className={cn(
          isLgScreen
            ? ''
            : 'flex flex-col justify-center items-center gap-6 mt-10'
        )}
      >
        {timelineData.events.map((event) => (
          <Event
            key={event.eventNumber}
            className={event.className}
            eventNumber={event.eventNumber}
            title={event.title}
            duration={event.duration}
            description={event.description}
          />
        ))}
      </div>
    </div>
  );
}

export default TimelineEvents;
