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
      title: 'Registration Opening',
      duration: 'Date: Coming Soon',
      description:
        'Applications open for student innovators and builders. Form your team and prepare your ideas.',
      className:
        'absolute lg:top-[100%] lg:left-[5%] xlg:left-[6%] xl:left-[9%]',
    },
    {
      eventNumber: 2,
      title: 'Online Qualifier',
      duration: 'Date: Coming Soon',
      description:
        'Round 1 — Submit your project proposal and early prototype virtually for evaluation.',
      className:
        'absolute lg:top-[225%] xlg:top-[220%] xl:top-[215%] lg:right-[0%] xlg:right-[2%] xl:right-[4%]',
    },
    {
      eventNumber: 3,
      title: 'Shortlist Announcement',
      duration: 'Date: Coming Soon',
      description:
        'Selected finalist teams are announced and invited to Ahmedabad for the Onsite Grand Finale.',
      className:
        'absolute lg:top-[360%] xlg:top-[350%] xl:top-[340%] lg:left-[0%] xlg:left-[2%] xl:left-[4%]',
    },
    {
      eventNumber: 4,
      title: 'Onsite Grand Finale',
      duration: 'Date & Venue: Coming Soon — Ahmedabad',
      description:
        'Round 2 — Finalists converge in Ahmedabad for the in-person build sprint and live jury demos.',
      className:
        'absolute lg:top-[495%] xlg:top-[485%] xl:top-[475%] lg:right-[0%] xlg:right-[2%] xl:right-[4%]',
    },
    {
      eventNumber: 5,
      title: 'Winner Announcement',
      duration: 'Date: Coming Soon',
      description:
        'Closing ceremony celebrating top innovations, track champions, and grand prizes worth up to ₹60,000.',
      className:
        'absolute lg:top-[645%] xlg:top-[635%] xl:top-[620%] lg:left-[6%] xlg:left-[8%] xl:left-[12%]',
    },
  ],
};
