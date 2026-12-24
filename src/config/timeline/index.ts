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
      title: 'Registrations Open (₹99)',
      duration: 'Now Live • Razorpay Checkout',
      description:
        'Register solo or in a team of 2–4 builders for ₹99/person. Invite teammates in 1 tap via WhatsApp and receive instant QR tickets.',
      className:
        'absolute lg:top-[100%] lg:left-[5%] xlg:left-[6%] xl:left-[9%]',
    },
    {
      eventNumber: 2,
      title: 'Online Qualifier (Round 1)',
      duration: 'Dates: Coming Soon • Remote',
      description:
        'Submit your GitHub repository, architecture brief, and a 3-minute prototype demo video for remote evaluation across your chosen track.',
      className:
        'absolute lg:top-[225%] xlg:top-[220%] xl:top-[215%] lg:right-[0%] xlg:right-[2%] xl:right-[4%]',
    },
    {
      eventNumber: 3,
      title: 'Finalist Shortlist',
      duration: 'Dates: Coming Soon',
      description:
        'Top teams advancing from Round 1 are notified via email & WhatsApp and invited to Ahmedabad for the Onsite Grand Finale.',
      className:
        'absolute lg:top-[360%] xlg:top-[350%] xl:top-[340%] lg:left-[0%] xlg:left-[2%] xl:left-[4%]',
    },
    {
      eventNumber: 4,
      title: 'Onsite Grand Finale',
      duration: 'Venue: Ahmedabad (Announcing Soon)',
      description:
        'Round 2 — Finalists check in with their QR E-Ticket for the live sprint, mentor checkpoints, refreshments, and in-person jury pitches.',
      className:
        'absolute lg:top-[495%] xlg:top-[485%] xl:top-[475%] lg:right-[0%] xlg:right-[2%] xl:right-[4%]',
    },
    {
      eventNumber: 5,
      title: 'Winners & Awards',
      duration: 'Closing Ceremony',
      description:
        'Celebrating grand winners, track champions, hardware/merchandise giveaways, cloud credits, and prizes worth up to ₹15+ Lakhs.',
      className:
        'absolute lg:top-[645%] xlg:top-[635%] xl:top-[620%] lg:left-[6%] xlg:left-[8%] xl:left-[12%]',
    },
  ],
};
