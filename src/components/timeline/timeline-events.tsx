import React, { useEffect, useState } from 'react';

import { timelineData } from '@/config/timeline';
import { cn } from '@/lib/utils';

import Event from './events';

function TimelineEvents() {
  const [isLgScreen, setIsLgScreen] = useState(true);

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
        <h2 className="font-wc-rough-trad font-normal leading-none text-[clamp(3.2rem,5vw,5.5rem)] text-[#F97316]">
          TIMELINE
        </h2>
        <p className="font-averta-std text-sm sm:text-base text-[#524a40] mt-2 text-center">
          Key milestones for Amdavad Hacks 2027 — Dates Coming Soon
        </p>
      </div>

      <div
        className={cn(
          isLgScreen
            ? 'flex flex-col gap-28 xl:gap-36 pt-8 pb-10'
            : 'flex flex-col justify-center items-center gap-6 mt-10'
        )}
      >
        {timelineData.events.map((event, idx) => {
          const desktopPos =
            idx % 2 === 0
              ? idx === 4
                ? 'self-start lg:ml-[6%] xl:ml-[10%]'
                : idx === 0
                  ? 'self-start lg:ml-[4%] xl:ml-[8%]'
                  : 'self-start lg:ml-[0%] xl:ml-[4%]'
              : 'self-end lg:mr-[0%] xl:mr-[4%]';

          return (
            <Event
              key={event.eventNumber}
              className={isLgScreen ? desktopPos : undefined}
              eventNumber={event.eventNumber}
              title={event.title}
              duration={event.duration}
              description={event.description}
            />
          );
        })}
      </div>
    </div>
  );
}

export default TimelineEvents;
