import { Db } from 'mongodb';
import {
  ParticipantDoc,
  TeamDoc,
  VolunteerApprovalStatus,
  VolunteerDiscountType,
  VolunteerDoc,
} from '@/types/registration';

export function getVolunteerApprovalStatus(
  volunteer: Pick<VolunteerDoc, 'approvalStatus' | 'active'>
): VolunteerApprovalStatus {
  if (
    volunteer.approvalStatus === 'pending' ||
    volunteer.approvalStatus === 'approved' ||
    volunteer.approvalStatus === 'rejected'
  ) {
    return volunteer.approvalStatus;
  }
  return volunteer.active ? 'approved' : 'pending';
}

export const VOLUNTEER_CODE_REGEX = /^[A-Z0-9_-]{3,20}$/;

export function normalizeVolunteerCode(raw: string | undefined | null): string {
  return (raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidVolunteerCode(code: string): boolean {
  return VOLUNTEER_CODE_REGEX.test(code);
}

export interface DiscountCalculation {
  applied: boolean;
  code: string | null;
  volunteerName: string | null;
  discountType: VolunteerDiscountType;
  discountValue: number;
  baseUnitPriceInr: number;
  discountPerSeatInr: number;
  finalUnitPriceInr: number;
  originalAmountInr: number;
  totalDiscountInr: number;
  finalAmountInr: number;
  finalAmountPaise: number;
}

export function computeVolunteerPricing(opts: {
  baseUnitPriceInr: number;
  seats: number;
  volunteer: VolunteerDoc | null;
}): DiscountCalculation {
  const { baseUnitPriceInr, seats, volunteer } = opts;
  const originalAmountInr = seats * baseUnitPriceInr;

  if (!volunteer || !volunteer.active) {
    return {
      applied: false,
      code: null,
      volunteerName: null,
      discountType: 'none',
      discountValue: 0,
      baseUnitPriceInr,
      discountPerSeatInr: 0,
      finalUnitPriceInr: baseUnitPriceInr,
      originalAmountInr,
      totalDiscountInr: 0,
      finalAmountInr: originalAmountInr,
      finalAmountPaise: originalAmountInr * 100,
    };
  }

  let discountPerSeatInr = 0;
  if (volunteer.discountType === 'flat_per_seat') {
    discountPerSeatInr = Math.min(
      Math.max(0, baseUnitPriceInr - 1),
      Math.max(0, Math.round(volunteer.discountValue || 0))
    );
  } else if (volunteer.discountType === 'percent') {
    const pct = Math.min(95, Math.max(0, Number(volunteer.discountValue || 0)));
    discountPerSeatInr = Math.min(
      Math.max(0, baseUnitPriceInr - 1),
      Math.floor((baseUnitPriceInr * pct) / 100)
    );
  }

  const finalUnitPriceInr = Math.max(1, baseUnitPriceInr - discountPerSeatInr);
  const finalAmountInr = seats * finalUnitPriceInr;
  const totalDiscountInr = originalAmountInr - finalAmountInr;

  return {
    applied: true,
    code: volunteer.code,
    volunteerName: volunteer.name,
    discountType: volunteer.discountType,
    discountValue: volunteer.discountValue,
    baseUnitPriceInr,
    discountPerSeatInr,
    finalUnitPriceInr,
    originalAmountInr,
    totalDiscountInr,
    finalAmountInr,
    finalAmountPaise: finalAmountInr * 100,
  };
}

export async function findActiveVolunteerByCode(
  db: Db,
  rawCode: string | undefined | null
): Promise<VolunteerDoc | null> {
  const code = normalizeVolunteerCode(rawCode);
  if (!isValidVolunteerCode(code)) return null;
  const volunteer = await db
    .collection<VolunteerDoc>('volunteers')
    .findOne({ code, active: true });
  if (!volunteer) return null;
  return getVolunteerApprovalStatus(volunteer) === 'approved'
    ? volunteer
    : null;
}

export function describeDiscount(
  discountType: VolunteerDiscountType,
  discountValue: number
): string {
  if (discountType === 'flat_per_seat' && discountValue > 0) {
    return `₹${discountValue} off per ticket`;
  }
  if (discountType === 'percent' && discountValue > 0) {
    return `${discountValue}% off per ticket`;
  }
  return 'Tracking / Referral Only (₹0 discount)';
}

export async function getVolunteerStatsSummary(
  db: Db,
  volunteer: VolunteerDoc
) {
  const [teams, participantsCount] = await Promise.all([
    db
      .collection<TeamDoc>('teams')
      .find({ referralCode: volunteer.code, status: 'confirmed' })
      .sort({ createdAt: -1 })
      .toArray(),
    db
      .collection<ParticipantDoc>('participants')
      .countDocuments({ referralCode: volunteer.code }),
  ]);

  const totalRevenueInr = teams.reduce(
    (sum, t) => sum + (t.totalPaidAmountInr || 0),
    0
  );
  const totalDiscountGivenInr = teams.reduce(
    (sum, t) => sum + (t.totalDiscountInr || 0),
    0
  );

  return {
    linkClicks: volunteer.linkClicks || 0,
    referredTeamsCount: teams.length,
    referredParticipantsCount: participantsCount,
    referredRevenueInr: totalRevenueInr,
    totalDiscountGivenInr,
    conversionRatePercent:
      volunteer.linkClicks > 0
        ? Number(((teams.length / volunteer.linkClicks) * 100).toFixed(1))
        : 0,
    // Privacy-safe summary for volunteer portal (no participant emails/phones)
    referredTeams: teams.map((t) => ({
      teamCode: t.teamCode,
      teamName: t.teamName,
      participationType: t.participationType,
      trackTitle: t.trackTitle,
      claimedSeats: t.claimedSeats,
      maxTeamSize: t.maxTeamSize,
      organization: t.leader.organization,
      totalPaidAmountInr: t.totalPaidAmountInr,
      createdAt: t.createdAt,
    })),
  };
}

export async function getAllVolunteersLeaderboard(db: Db) {
  const [volunteers, teams, participants] = await Promise.all([
    db
      .collection<VolunteerDoc>('volunteers')
      .find({})
      .sort({ createdAt: -1 })
      .toArray(),
    db
      .collection<TeamDoc>('teams')
      .find({ referralCode: { $nin: [null, ''] }, status: 'confirmed' })
      .toArray(),
    db
      .collection<ParticipantDoc>('participants')
      .find(
        { referralCode: { $nin: [null, ''] } },
        { projection: { referralCode: 1 } }
      )
      .toArray(),
  ]);

  const teamsByCode = new Map<string, TeamDoc[]>();
  for (const t of teams) {
    if (!t.referralCode) continue;
    const arr = teamsByCode.get(t.referralCode) || [];
    arr.push(t);
    teamsByCode.set(t.referralCode, arr);
  }

  const participantsCountByCode = new Map<string, number>();
  for (const p of participants) {
    if (!p.referralCode) continue;
    participantsCountByCode.set(
      p.referralCode,
      (participantsCountByCode.get(p.referralCode) || 0) + 1
    );
  }

  return volunteers
    .map((v) => {
      const refTeams = teamsByCode.get(v.code) || [];
      const referredParticipantsCount =
        participantsCountByCode.get(v.code) || 0;
      const referredRevenueInr = refTeams.reduce(
        (sum, t) => sum + (t.totalPaidAmountInr || 0),
        0
      );
      const totalDiscountGivenInr = refTeams.reduce(
        (sum, t) => sum + (t.totalDiscountInr || 0),
        0
      );
      return {
        code: v.code,
        name: v.name,
        email: v.email,
        phone: v.phone,
        organization: v.organization,
        roleTitle: v.roleTitle,
        city: v.city || '',
        availability: v.availability || 'both',
        motivation: v.motivation || '',
        discountType: v.discountType,
        discountValue: v.discountValue,
        discountLabel: describeDiscount(v.discountType, v.discountValue),
        active: v.active,
        approvalStatus: getVolunteerApprovalStatus(v),
        reviewedAt: v.reviewedAt || null,
        linkClicks: v.linkClicks || 0,
        createdBy: v.createdBy,
        createdAt: v.createdAt,
        referredTeamsCount: refTeams.length,
        referredParticipantsCount,
        referredRevenueInr,
        totalDiscountGivenInr,
      };
    })
    .sort(
      (a, b) =>
        b.referredParticipantsCount - a.referredParticipantsCount ||
        b.referredTeamsCount - a.referredTeamsCount ||
        b.linkClicks - a.linkClicks
    );
}

export interface PublicVolunteerLeaderboardEntry {
  rank: number;
  code: string;
  name: string;
  organization: string;
  city: string;
  referredTeamsCount: number;
  referredParticipantsCount: number;
  linkClicks: number;
  isCurrentUser: boolean;
}

export async function getPublicVolunteerLeaderboard(
  db: Db,
  currentCode: string,
  limit = 25
): Promise<{
  entries: PublicVolunteerLeaderboardEntry[];
  myRank: number | null;
  totalRankedVolunteers: number;
}> {
  const all = await getAllVolunteersLeaderboard(db);
  // Only include approved & active volunteers; strip all PII (email, phone, revenue, discounts)
  const ranked = all
    .filter((v) => v.approvalStatus === 'approved' && v.active)
    .map((v, idx) => ({
      rank: idx + 1,
      code: v.code,
      name: v.name,
      organization: v.organization,
      city: v.city || '',
      referredTeamsCount: v.referredTeamsCount,
      referredParticipantsCount: v.referredParticipantsCount,
      linkClicks: v.linkClicks,
      isCurrentUser: v.code === currentCode,
    }));

  const mine = ranked.find((entry) => entry.isCurrentUser);
  const top = ranked.slice(0, limit);
  if (mine && !top.some((entry) => entry.isCurrentUser)) {
    top.push(mine);
  }

  return {
    entries: top,
    myRank: mine ? mine.rank : null,
    totalRankedVolunteers: ranked.length,
  };
}
