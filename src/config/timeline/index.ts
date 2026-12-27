export interface TimelineMilestone {
  eventNumber: number;
  title: string;
  duration: string;
  description: string;
  className: string;
}

export const timelineData: { events: TimelineMilestone[] } = {
  events: [
    {
      eventNumber: 1,
      title: 'Registrations Open',
      duration: '₹99 / Person',
      description: 'Solo or teams of 2–4.',
      className:
        'absolute lg:top-[100%] lg:left-[5%] xlg:left-[6%] xl:left-[9%]',
    },
    {
      eventNumber: 2,
      title: 'Online Qualifier (Round 1)',
      duration: '17–18 April 2027',
      description: 'Online round across India.',
      className:
        'absolute lg:top-[225%] xlg:top-[220%] xl:top-[215%] lg:right-[0%] xlg:right-[2%] xl:right-[4%]',
    },
    {
      eventNumber: 3,
      title: 'Finalist Shortlist',
      duration: 'Coming Soon',
      description: 'Shortlisted teams notified.',
      className:
        'absolute lg:top-[360%] xlg:top-[350%] xl:top-[340%] lg:left-[0%] xlg:left-[2%] xl:left-[4%]',
    },
    {
      eventNumber: 4,
      title: 'Onsite Grand Finale',
      duration: 'Ahmedabad • Coming Soon',
      description: 'Build sprint and jury pitches.',
      className:
        'absolute lg:top-[495%] xlg:top-[485%] xl:top-[475%] lg:right-[0%] xlg:right-[2%] xl:right-[4%]',
    },
    {
      eventNumber: 5,
      title: 'Winners & Awards',
      duration: 'Closing Ceremony',
      description: 'Prizes worth up to ₹15+ Lakhs.',
      className:
        'absolute lg:top-[645%] xlg:top-[635%] xl:top-[620%] lg:left-[6%] xlg:left-[8%] xl:left-[12%]',
    },
  ],
};
