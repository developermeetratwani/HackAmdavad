import { Db } from 'mongodb';
import { EVENT_CONFIG } from '@/config/event';
import { tracksConfig } from '@/config/tracks';
import {
  generateMerchantOrderId,
  generateSecureToken,
  generateTeamCode,
  generateTicketId,
  signQrTicket,
} from '@/lib/crypto-utils';
import {
  sendConfirmationTicketEmail,
  sendLeaderMemberJoinedEmail,
  sendSeatUpgradeEmail,
} from '@/lib/email';
import {
  syncParticipantToFirebase,
  syncPaymentToFirebase,
  syncTeamToFirebase,
} from '@/lib/firebase-sync';
import { ensureRegistrationIndexes } from '@/lib/mongodb';
import {
  createRazorpayOrder,
  fetchRazorpayOrderPaymentStatus,
  inferRazorpayEnv,
} from '@/lib/razorpay';
import { getEffectiveIntegrations, getSigningSecret } from '@/lib/settings';
import {
  computeVolunteerPricing,
  findActiveVolunteerByCode,
} from '@/lib/volunteers';
import {
  ParticipantDoc,
  ParticipantFormInput,
  PaymentDoc,
  TeamDoc,
  TeamRegistrationInput,
} from '@/types/registration';

export interface InitiateCheckoutResult {
  ok: boolean;
  merchantOrderId?: string;
  razorpayOrderId?: string;
  keyId?: string;
  amountPaise?: number;
  amountInr?: number;
  currency?: string;
  providerMode?: string;
  providerEnv?: string;
  error?: string;
  statusCode?: number;
}

export async function initiateTeamRegistration(opts: {
  db: Db;
  input: TeamRegistrationInput;
  baseUrl: string;
}): Promise<InitiateCheckoutResult> {
  const { db, input } = opts;
  await ensureRegistrationIndexes(db);
  const cfg = await getEffectiveIntegrations(db);

  if (!cfg.registrationOpen) {
    return {
      ok: false,
      statusCode: 403,
      error: 'Registrations are currently closed by the organizers.',
    };
  }

  const teamNameNormalized = input.teamName
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  const existingTeam = await db
    .collection<TeamDoc>('teams')
    .findOne({ teamNameNormalized });
  if (existingTeam) {
    return {
      ok: false,
      statusCode: 409,
      error: `Team name "${input.teamName}" is already registered. Please choose another unique name.`,
    };
  }

  const existingParticipant = await db
    .collection<ParticipantDoc>('participants')
    .findOne({ email: input.leader.email });
  if (existingParticipant) {
    return {
      ok: false,
      statusCode: 409,
      error:
        'This email address is already registered for Amdavad Hacks 2027. Sign in at /login or use a different email.',
    };
  }

  const seatsToPay = input.seatsToPayNow;
  const volunteer = input.referralCode
    ? await findActiveVolunteerByCode(db, input.referralCode)
    : null;
  if (input.referralCode && !volunteer) {
    return {
      ok: false,
      statusCode: 400,
      error: `Referral / coupon code "${input.referralCode}" is invalid or inactive.`,
    };
  }

  const pricing = computeVolunteerPricing({
    baseUnitPriceInr: cfg.ticketPriceInr,
    seats: seatsToPay,
    volunteer,
  });

  const unitPriceInr = pricing.finalUnitPriceInr;
  const amountInr = pricing.finalAmountInr;
  const amountPaise = pricing.finalAmountPaise;

  const merchantOrderId = generateMerchantOrderId('AH27REG');
  const teamCode = generateTeamCode();
  const inviteToken = generateSecureToken(12);
  const leaderAccessToken = generateSecureToken(16);

  const rzpResult = await createRazorpayOrder(
    {
      amount: amountPaise,
      currency: 'INR',
      receipt: merchantOrderId,
      notes: {
        purpose: 'team_registration',
        teamCode,
        teamName: input.teamName.slice(0, 40),
        email: input.leader.email.slice(0, 60),
      },
    },
    {
      keyId: cfg.razorpayKeyId,
      keySecret: cfg.razorpayKeySecret,
    }
  );

  if (!rzpResult.ok) {
    return {
      ok: false,
      statusCode: rzpResult.statusCode === 401 ? 502 : rzpResult.statusCode,
      error: rzpResult.error || 'Unable to initiate Razorpay payment.',
    };
  }

  const providerEnv = inferRazorpayEnv(cfg.razorpayKeyId);

  const paymentDoc: PaymentDoc = {
    merchantOrderId,
    razorpayOrderId: rzpResult.order.order_id,
    razorpayPaymentId: null,
    purpose: 'team_registration',
    teamCode,
    payerName: input.leader.fullName,
    payerEmail: input.leader.email,
    payerPhone: input.leader.phone,
    seatsPurchased: seatsToPay,
    unitPriceInr,
    originalAmountInr: pricing.originalAmountInr,
    discountInr: pricing.totalDiscountInr,
    referralCode: pricing.code,
    amountInr,
    amountPaise: rzpResult.order.amount,
    providerMode: 'razorpay',
    providerEnv,
    status: 'INITIATED',
    draftPayload: {
      registration: input,
      teamCode,
      inviteToken,
      leaderAccessToken,
      referralCode: pricing.code,
      volunteerName: pricing.volunteerName,
      discountPerSeatInr: pricing.discountPerSeatInr,
      totalDiscountInr: pricing.totalDiscountInr,
    },
    webhookEvents: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await db.collection<PaymentDoc>('payments').insertOne(paymentDoc);

  return {
    ok: true,
    merchantOrderId,
    razorpayOrderId: rzpResult.order.order_id,
    keyId: cfg.razorpayKeyId,
    amountPaise: rzpResult.order.amount,
    amountInr,
    currency: rzpResult.order.currency,
    providerMode: 'razorpay',
    providerEnv,
  };
}

export async function claimPrepaidTeamSeat(opts: {
  db: Db;
  inviteToken: string;
  member: ParticipantFormInput;
  baseUrl: string;
}): Promise<{
  ok: boolean;
  ticketId?: string;
  qrSignature?: string;
  teamCode?: string;
  error?: string;
  statusCode?: number;
}> {
  const { db, inviteToken, member, baseUrl } = opts;
  await ensureRegistrationIndexes(db);

  const existingParticipant = await db
    .collection<ParticipantDoc>('participants')
    .findOne({ email: member.email });
  if (existingParticipant) {
    return {
      ok: false,
      statusCode: 409,
      error:
        'This email address is already registered for Amdavad Hacks 2027. Sign in at /login or use a different email.',
    };
  }

  const team = await db
    .collection<TeamDoc>('teams')
    .findOne({ inviteToken, status: 'confirmed' });
  if (!team) {
    return {
      ok: false,
      statusCode: 404,
      error: 'Invalid or expired team invite link.',
    };
  }

  if (team.claimedSeats >= team.paidSeats) {
    return {
      ok: false,
      statusCode: 402,
      error:
        'No pre-paid seats left on this team. Use the paid join option instead.',
    };
  }

  const updatedTeam = await db.collection<TeamDoc>('teams').findOneAndUpdate(
    {
      inviteToken,
      status: 'confirmed',
      $expr: { $lt: ['$claimedSeats', '$paidSeats'] },
    },
    {
      $inc: { claimedSeats: 1 },
      $set: { updatedAt: new Date() },
    },
    { returnDocument: 'after' }
  );

  if (!updatedTeam) {
    return {
      ok: false,
      statusCode: 409,
      error:
        'The remaining pre-paid seat was just claimed by another teammate.',
    };
  }

  const signingSecret = await getSigningSecret(db);
  const ticketId = generateTicketId();
  const qrSignature = await signQrTicket(
    signingSecret,
    ticketId,
    updatedTeam.teamCode
  );

  const participantDoc: ParticipantDoc = {
    ticketId,
    qrSignature,
    teamCode: updatedTeam.teamCode,
    teamName: updatedTeam.teamName,
    role: 'member',
    seatNumber: updatedTeam.claimedSeats,
    ...member,
    githubUrl: member.githubUrl || '',
    linkedinUrl: member.linkedinUrl || '',
    portfolioUrl: member.portfolioUrl || '',
    paymentStatus: 'covered_by_leader',
    paymentOrderId: 'PREPAID_BY_LEADER',
    merchantOrderId: updatedTeam.merchantOrderId || null,
    razorpayOrderId: updatedTeam.razorpayOrderId || null,
    razorpayPaymentId: updatedTeam.razorpayPaymentId || null,
    ticketAmountInr: 0,
    referralCode: updatedTeam.referralCode || null,
    checkedIn: false,
    checkedInAt: null,
    checkedInBy: null,
    confirmationEmailSent: false,
    confirmationEmailSentAt: null,
    event: EVENT_CONFIG.name,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  try {
    await db
      .collection<ParticipantDoc>('participants')
      .insertOne(participantDoc);
  } catch (err) {
    // Roll back claimed seat increment if insert fails (e.g. duplicate race)
    await db
      .collection<TeamDoc>('teams')
      .updateOne(
        { teamCode: updatedTeam.teamCode, claimedSeats: { $gt: 0 } },
        { $inc: { claimedSeats: -1 }, $set: { updatedAt: new Date() } }
      )
      .catch(() => {});
    throw err;
  }
  const cfg = await getEffectiveIntegrations(db);
  const seatLabelPrice =
    updatedTeam.paidSeats > 0 && updatedTeam.totalPaidAmountInr > 0
      ? Math.max(
          1,
          Math.round(updatedTeam.totalPaidAmountInr / updatedTeam.paidSeats)
        )
      : cfg.ticketPriceInr;

  await Promise.allSettled([
    sendConfirmationTicketEmail({
      db,
      participant: participantDoc,
      team: updatedTeam,
      baseUrl,
      amountPaidLabel: `₹${seatLabelPrice} Seat Pre-Paid by Team Leader`,
      paymentRef: `TEAM-${updatedTeam.teamCode}`,
    }),
    sendLeaderMemberJoinedEmail({
      db,
      team: updatedTeam,
      newMember: participantDoc,
      baseUrl,
    }),
    syncTeamToFirebase(updatedTeam),
    syncParticipantToFirebase(participantDoc),
  ]);

  return {
    ok: true,
    ticketId,
    qrSignature,
    teamCode: updatedTeam.teamCode,
  };
}

export async function initiateSelfPayMemberJoin(opts: {
  db: Db;
  inviteToken: string;
  member: ParticipantFormInput;
  baseUrl: string;
}): Promise<InitiateCheckoutResult> {
  const { db, inviteToken, member } = opts;
  await ensureRegistrationIndexes(db);
  const cfg = await getEffectiveIntegrations(db);

  if (!cfg.registrationOpen) {
    return {
      ok: false,
      statusCode: 403,
      error: 'Registrations are currently closed.',
    };
  }

  const existingParticipant = await db
    .collection<ParticipantDoc>('participants')
    .findOne({ email: member.email });
  if (existingParticipant) {
    return {
      ok: false,
      statusCode: 409,
      error:
        'This email address is already registered for Amdavad Hacks 2027. Sign in at /login or use a different email.',
    };
  }

  const team = await db
    .collection<TeamDoc>('teams')
    .findOne({ inviteToken, status: 'confirmed' });
  if (!team) {
    return {
      ok: false,
      statusCode: 404,
      error: 'Invalid or expired team invite link.',
    };
  }

  if (team.claimedSeats >= team.maxTeamSize) {
    return {
      ok: false,
      statusCode: 409,
      error: `Team "${team.teamName}" is already full (${team.maxTeamSize}/${team.maxTeamSize} members).`,
    };
  }

  if (team.claimedSeats < team.paidSeats) {
    return {
      ok: false,
      statusCode: 400,
      error:
        'This team still has a pre-paid seat available — claim it directly without payment!',
    };
  }

  if (!team.allowSelfPayJoin) {
    return {
      ok: false,
      statusCode: 403,
      error:
        'This team leader has locked self-pay joining. Ask your team leader to enable open seats or buy extra seats in their dashboard.',
    };
  }

  const volunteer = team.referralCode
    ? await findActiveVolunteerByCode(db, team.referralCode)
    : null;
  const pricing = computeVolunteerPricing({
    baseUnitPriceInr: cfg.ticketPriceInr,
    seats: 1,
    volunteer,
  });
  const unitPriceInr = pricing.finalUnitPriceInr;
  const amountPaise = pricing.finalAmountPaise;
  const merchantOrderId = generateMerchantOrderId('AH27JOIN');

  const rzpResult = await createRazorpayOrder(
    {
      amount: amountPaise,
      currency: 'INR',
      receipt: merchantOrderId,
      notes: {
        purpose: 'member_join',
        teamCode: team.teamCode,
        memberName: member.fullName.slice(0, 40),
        email: member.email.slice(0, 60),
      },
    },
    {
      keyId: cfg.razorpayKeyId,
      keySecret: cfg.razorpayKeySecret,
    }
  );

  if (!rzpResult.ok) {
    return {
      ok: false,
      statusCode: rzpResult.statusCode === 401 ? 502 : rzpResult.statusCode,
      error: rzpResult.error || 'Unable to initiate Razorpay checkout.',
    };
  }

  const providerEnv = inferRazorpayEnv(cfg.razorpayKeyId);

  await db.collection<PaymentDoc>('payments').insertOne({
    merchantOrderId,
    razorpayOrderId: rzpResult.order.order_id,
    razorpayPaymentId: null,
    purpose: 'member_join',
    teamCode: team.teamCode,
    payerName: member.fullName,
    payerEmail: member.email,
    payerPhone: member.phone,
    seatsPurchased: 1,
    unitPriceInr,
    originalAmountInr: pricing.originalAmountInr,
    discountInr: pricing.totalDiscountInr,
    referralCode: team.referralCode || null,
    amountInr: unitPriceInr,
    amountPaise: rzpResult.order.amount,
    providerMode: 'razorpay',
    providerEnv,
    status: 'INITIATED',
    draftPayload: {
      inviteToken,
      member,
    },
    webhookEvents: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return {
    ok: true,
    merchantOrderId,
    razorpayOrderId: rzpResult.order.order_id,
    keyId: cfg.razorpayKeyId,
    amountPaise: rzpResult.order.amount,
    amountInr: unitPriceInr,
    currency: rzpResult.order.currency,
    providerMode: 'razorpay',
    providerEnv,
  };
}

export async function initiateAddSeatsCheckout(opts: {
  db: Db;
  team: TeamDoc;
  extraSeats: number;
  baseUrl: string;
}): Promise<InitiateCheckoutResult> {
  const { db, team, extraSeats } = opts;
  const cfg = await getEffectiveIntegrations(db);
  if (!cfg.registrationOpen) {
    return {
      ok: false,
      statusCode: 403,
      error: 'Registrations are currently closed.',
    };
  }

  if (extraSeats < 1 || team.paidSeats + extraSeats > cfg.maxTeamSize) {
    return {
      ok: false,
      statusCode: 400,
      error: `You can add at most ${cfg.maxTeamSize - team.paidSeats} more seat(s) (max ${cfg.maxTeamSize} members per team).`,
    };
  }

  const volunteer = team.referralCode
    ? await findActiveVolunteerByCode(db, team.referralCode)
    : null;
  const pricing = computeVolunteerPricing({
    baseUnitPriceInr: cfg.ticketPriceInr,
    seats: extraSeats,
    volunteer,
  });
  const unitPriceInr = pricing.finalUnitPriceInr;
  const amountInr = pricing.finalAmountInr;
  const amountPaise = pricing.finalAmountPaise;
  const merchantOrderId = generateMerchantOrderId('AH27SEAT');

  const rzpResult = await createRazorpayOrder(
    {
      amount: amountPaise,
      currency: 'INR',
      receipt: merchantOrderId,
      notes: {
        purpose: 'add_seats',
        teamCode: team.teamCode,
        extraSeats,
      },
    },
    {
      keyId: cfg.razorpayKeyId,
      keySecret: cfg.razorpayKeySecret,
    }
  );

  if (!rzpResult.ok) {
    return {
      ok: false,
      statusCode: rzpResult.statusCode === 401 ? 502 : rzpResult.statusCode,
      error: rzpResult.error || 'Unable to initiate Razorpay checkout.',
    };
  }

  const providerEnv = inferRazorpayEnv(cfg.razorpayKeyId);

  await db.collection<PaymentDoc>('payments').insertOne({
    merchantOrderId,
    razorpayOrderId: rzpResult.order.order_id,
    razorpayPaymentId: null,
    purpose: 'add_seats',
    teamCode: team.teamCode,
    payerName: team.leader.name,
    payerEmail: team.leader.email,
    payerPhone: team.leader.phone,
    seatsPurchased: extraSeats,
    unitPriceInr,
    originalAmountInr: pricing.originalAmountInr,
    discountInr: pricing.totalDiscountInr,
    referralCode: team.referralCode || null,
    amountInr,
    amountPaise: rzpResult.order.amount,
    providerMode: 'razorpay',
    providerEnv,
    status: 'INITIATED',
    draftPayload: {
      extraSeats,
    },
    webhookEvents: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return {
    ok: true,
    merchantOrderId,
    razorpayOrderId: rzpResult.order.order_id,
    keyId: cfg.razorpayKeyId,
    amountPaise: rzpResult.order.amount,
    amountInr,
    currency: rzpResult.order.currency,
    providerMode: 'razorpay',
    providerEnv,
  };
}

export async function finalizeConfirmedPayment(opts: {
  db: Db;
  merchantOrderId: string;
  razorpayPaymentId?: string | null;
  paymentMethodDetail?: string | null;
  baseUrl: string;
  source: string;
  rawEvent?: unknown;
}): Promise<{
  ok: boolean;
  payment?: PaymentDoc | null;
  ticketId?: string | null;
  qrSignature?: string | null;
  teamCode?: string | null;
  leaderAccessToken?: string | null;
  error?: string;
}> {
  const {
    db,
    merchantOrderId,
    razorpayPaymentId,
    paymentMethodDetail,
    baseUrl,
    source,
    rawEvent,
  } = opts;
  await ensureRegistrationIndexes(db);

  // Atomically claim finalization right so simultaneous verify + status poll never double-issues tickets
  const claimed = await db.collection<PaymentDoc>('payments').findOneAndUpdate(
    {
      merchantOrderId,
      finalizedAt: { $in: [null, undefined] },
      status: { $in: ['INITIATED', 'PENDING'] },
    },
    {
      $set: {
        status: 'COMPLETED',
        finalizedAt: new Date(),
        completedAt: new Date(),
        updatedAt: new Date(),
        ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
        ...(paymentMethodDetail ? { paymentMethodDetail } : {}),
      },
      $push: {
        webhookEvents: {
          receivedAt: new Date(),
          source,
          status: 'COMPLETED',
          raw: rawEvent,
        },
      },
    },
    { returnDocument: 'after' }
  );

  if (!claimed) {
    const existing = await db
      .collection<PaymentDoc>('payments')
      .findOne({ merchantOrderId });
    if (!existing) {
      return { ok: false, error: 'Payment order not found.' };
    }
    const existingTeam = await db
      .collection<TeamDoc>('teams')
      .findOne({ teamCode: existing.teamCode });
    const existingTicket = existing.finalizedTicketId
      ? await db
          .collection<ParticipantDoc>('participants')
          .findOne({ ticketId: existing.finalizedTicketId })
      : null;

    return {
      ok: existing.status === 'COMPLETED',
      payment: existing,
      ticketId: existing.finalizedTicketId || existingTicket?.ticketId || null,
      qrSignature: existingTicket?.qrSignature || null,
      teamCode: existing.teamCode,
      leaderAccessToken: existingTeam?.leaderAccessToken || null,
    };
  }

  const signingSecret = await getSigningSecret(db);

  if (claimed.purpose === 'team_registration') {
    const draft = claimed.draftPayload as {
      registration: TeamRegistrationInput;
      teamCode: string;
      inviteToken: string;
      leaderAccessToken: string;
      referralCode?: string | null;
      volunteerName?: string | null;
      discountPerSeatInr?: number;
      totalDiscountInr?: number;
    };
    const reg = draft.registration;
    const trackObj = tracksConfig.tracks.find((t) => t.id === reg.trackId);
    const trackTitle = trackObj?.title || reg.trackId;
    const teamNameNormalized = reg.teamName
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

    const teamDoc: TeamDoc = {
      teamCode: draft.teamCode,
      inviteToken: draft.inviteToken,
      leaderAccessToken: draft.leaderAccessToken,
      teamName: reg.teamName,
      teamNameNormalized,
      participationType: reg.participationType,
      paymentModel: reg.paymentModel,
      maxTeamSize: reg.maxTeamSize,
      paidSeats: reg.seatsToPayNow,
      claimedSeats: 1,
      allowSelfPayJoin: reg.paymentModel === 'split_per_member',
      trackId: reg.trackId,
      trackTitle,
      projectTitle: reg.projectTitle || '',
      projectAbstract: reg.projectAbstract || '',
      techStack: reg.techStack || '',
      leader: {
        name: reg.leader.fullName,
        email: reg.leader.email,
        phone: reg.leader.phone,
        whatsappNumber: reg.leader.whatsappNumber,
        organization: reg.leader.organization,
        profileType: reg.leader.profileType,
        city: reg.leader.city,
        state: reg.leader.state,
      },
      status: 'confirmed',
      referralCode: draft.referralCode || null,
      volunteerName: draft.volunteerName || null,
      discountPerSeatInr: draft.discountPerSeatInr || 0,
      totalDiscountInr: draft.totalDiscountInr || 0,
      totalPaidAmountInr: claimed.amountInr,
      totalPaidAmountPaise: claimed.amountPaise,
      merchantOrderId,
      paymentOrderId: merchantOrderId,
      razorpayOrderId: claimed.razorpayOrderId || null,
      razorpayPaymentId: razorpayPaymentId || claimed.razorpayPaymentId || null,
      merchantOrderIds: [merchantOrderId],
      razorpayOrderIds: claimed.razorpayOrderId
        ? [claimed.razorpayOrderId]
        : [],
      razorpayPaymentIds:
        razorpayPaymentId || claimed.razorpayPaymentId
          ? [String(razorpayPaymentId || claimed.razorpayPaymentId)]
          : [],
      event: EVENT_CONFIG.name,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    try {
      await db.collection<TeamDoc>('teams').insertOne(teamDoc);
    } catch (err) {
      const existingByCode = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode: draft.teamCode });
      if (!existingByCode) {
        await db.collection<PaymentDoc>('payments').updateOne(
          { merchantOrderId },
          {
            $set: {
              status: 'NEEDS_REFUND_TEAM_FULL',
              failureReason:
                err instanceof Error
                  ? err.message
                  : 'Team name/email conflict during payment finalization.',
              updatedAt: new Date(),
            },
          }
        );
        return {
          ok: false,
          payment: claimed,
          error:
            'Team name or email was claimed while payment was in flight. Contact organizers with your Order ID.',
        };
      }
    }

    const ticketId = generateTicketId();
    const qrSignature = await signQrTicket(
      signingSecret,
      ticketId,
      draft.teamCode
    );

    const leaderParticipant: ParticipantDoc = {
      ticketId,
      qrSignature,
      teamCode: draft.teamCode,
      teamName: reg.teamName,
      role: 'leader',
      seatNumber: 1,
      ...reg.leader,
      githubUrl: reg.leader.githubUrl || '',
      linkedinUrl: reg.leader.linkedinUrl || '',
      portfolioUrl: reg.leader.portfolioUrl || '',
      paymentStatus: 'paid',
      paymentOrderId: merchantOrderId,
      merchantOrderId,
      razorpayOrderId: claimed.razorpayOrderId || null,
      razorpayPaymentId: razorpayPaymentId || claimed.razorpayPaymentId || null,
      ticketAmountInr: claimed.amountInr,
      referralCode: claimed.referralCode || draft.referralCode || null,
      checkedIn: false,
      checkedInAt: null,
      checkedInBy: null,
      confirmationEmailSent: false,
      confirmationEmailSentAt: null,
      event: EVENT_CONFIG.name,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db
      .collection<ParticipantDoc>('participants')
      .insertOne(leaderParticipant);
    await db
      .collection<PaymentDoc>('payments')
      .updateOne(
        { merchantOrderId },
        { $set: { finalizedTicketId: ticketId, ticketId } }
      );

    await Promise.allSettled([
      sendConfirmationTicketEmail({
        db,
        participant: leaderParticipant,
        team: teamDoc,
        baseUrl,
        amountPaidLabel: `₹${claimed.amountInr} Paid via Razorpay (${claimed.seatsPurchased} ${claimed.seatsPurchased === 1 ? 'seat' : 'seats'})`,
        paymentRef: razorpayPaymentId || merchantOrderId,
      }),
      syncTeamToFirebase(teamDoc),
      syncParticipantToFirebase(leaderParticipant),
      syncPaymentToFirebase({
        ...claimed,
        finalizedTicketId: ticketId,
        ticketId,
      }),
    ]);

    return {
      ok: true,
      payment: claimed,
      ticketId,
      qrSignature,
      teamCode: draft.teamCode,
      leaderAccessToken: draft.leaderAccessToken,
    };
  }

  if (claimed.purpose === 'member_join') {
    const draft = claimed.draftPayload as {
      inviteToken: string;
      member: ParticipantFormInput;
    };

    const updatedTeam = await db.collection<TeamDoc>('teams').findOneAndUpdate(
      {
        teamCode: claimed.teamCode,
        status: 'confirmed',
        $expr: { $lt: ['$claimedSeats', '$maxTeamSize'] },
      },
      {
        $inc: {
          claimedSeats: 1,
          paidSeats: 1,
          totalPaidAmountInr: claimed.amountInr,
          totalPaidAmountPaise: claimed.amountPaise,
        },
        $set: {
          participationType: 'team',
          updatedAt: new Date(),
        },
        $addToSet: {
          merchantOrderIds: merchantOrderId,
          ...(claimed.razorpayOrderId
            ? { razorpayOrderIds: claimed.razorpayOrderId }
            : {}),
          ...(razorpayPaymentId || claimed.razorpayPaymentId
            ? {
                razorpayPaymentIds: String(
                  razorpayPaymentId || claimed.razorpayPaymentId
                ),
              }
            : {}),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updatedTeam) {
      await db.collection<PaymentDoc>('payments').updateOne(
        { merchantOrderId },
        {
          $set: {
            status: 'NEEDS_REFUND_TEAM_FULL',
            failureReason:
              'Team reached maximum capacity before payment completed.',
            updatedAt: new Date(),
          },
        }
      );
      return {
        ok: false,
        payment: claimed,
        error:
          'Team became full while payment was processing. Please contact organizers for refund.',
      };
    }

    const ticketId = generateTicketId();
    const qrSignature = await signQrTicket(
      signingSecret,
      ticketId,
      updatedTeam.teamCode
    );

    const memberDoc: ParticipantDoc = {
      ticketId,
      qrSignature,
      teamCode: updatedTeam.teamCode,
      teamName: updatedTeam.teamName,
      role: 'member',
      seatNumber: updatedTeam.claimedSeats,
      ...draft.member,
      githubUrl: draft.member.githubUrl || '',
      linkedinUrl: draft.member.linkedinUrl || '',
      portfolioUrl: draft.member.portfolioUrl || '',
      paymentStatus: 'paid',
      paymentOrderId: merchantOrderId,
      merchantOrderId,
      razorpayOrderId: claimed.razorpayOrderId || null,
      razorpayPaymentId: razorpayPaymentId || claimed.razorpayPaymentId || null,
      ticketAmountInr: claimed.amountInr,
      referralCode: claimed.referralCode || updatedTeam.referralCode || null,
      checkedIn: false,
      checkedInAt: null,
      checkedInBy: null,
      confirmationEmailSent: false,
      confirmationEmailSentAt: null,
      event: EVENT_CONFIG.name,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection<ParticipantDoc>('participants').insertOne(memberDoc);
    await db
      .collection<PaymentDoc>('payments')
      .updateOne(
        { merchantOrderId },
        { $set: { finalizedTicketId: ticketId, ticketId } }
      );

    await Promise.allSettled([
      sendConfirmationTicketEmail({
        db,
        participant: memberDoc,
        team: updatedTeam,
        baseUrl,
        amountPaidLabel: `₹${claimed.amountInr} Paid via Razorpay`,
        paymentRef: razorpayPaymentId || merchantOrderId,
      }),
      sendLeaderMemberJoinedEmail({
        db,
        team: updatedTeam,
        newMember: memberDoc,
        baseUrl,
      }),
      syncTeamToFirebase(updatedTeam),
      syncParticipantToFirebase(memberDoc),
      syncPaymentToFirebase({
        ...claimed,
        finalizedTicketId: ticketId,
        ticketId,
      }),
    ]);

    return {
      ok: true,
      payment: claimed,
      ticketId,
      qrSignature,
      teamCode: updatedTeam.teamCode,
    };
  }

  // purpose === 'add_seats'
  const extraSeats = Number(
    (claimed.draftPayload as { extraSeats?: number })?.extraSeats ||
      claimed.seatsPurchased ||
      1
  );
  const existingTeam = await db
    .collection<TeamDoc>('teams')
    .findOne({ teamCode: claimed.teamCode });
  const cfg = await getEffectiveIntegrations(db);
  const nextPaid = (existingTeam?.paidSeats || 1) + extraSeats;
  const nextMax = Math.min(
    cfg.maxTeamSize,
    Math.max(existingTeam?.maxTeamSize || 1, nextPaid)
  );

  const updatedTeam = await db.collection<TeamDoc>('teams').findOneAndUpdate(
    { teamCode: claimed.teamCode },
    {
      $set: {
        participationType: nextMax > 1 ? 'team' : 'solo',
        maxTeamSize: nextMax,
        updatedAt: new Date(),
      },
      $inc: {
        paidSeats: extraSeats,
        totalDiscountInr: claimed.discountInr || 0,
        totalPaidAmountInr: claimed.amountInr,
        totalPaidAmountPaise: claimed.amountPaise,
      },
      $addToSet: {
        merchantOrderIds: merchantOrderId,
        ...(claimed.razorpayOrderId
          ? { razorpayOrderIds: claimed.razorpayOrderId }
          : {}),
        ...(razorpayPaymentId || claimed.razorpayPaymentId
          ? {
              razorpayPaymentIds: String(
                razorpayPaymentId || claimed.razorpayPaymentId
              ),
            }
          : {}),
      },
    },
    { returnDocument: 'after' }
  );

  if (updatedTeam) {
    await Promise.allSettled([
      sendSeatUpgradeEmail({
        db,
        team: updatedTeam,
        seatsAdded: extraSeats,
        amountPaidInr: claimed.amountInr,
        paymentRef: razorpayPaymentId || merchantOrderId,
        baseUrl,
      }),
      syncTeamToFirebase(updatedTeam),
      syncPaymentToFirebase(claimed),
    ]);
  }

  const leaderTicket = await db
    .collection<ParticipantDoc>('participants')
    .findOne({ teamCode: claimed.teamCode, role: 'leader' });

  return {
    ok: true,
    payment: claimed,
    ticketId: leaderTicket?.ticketId || null,
    qrSignature: leaderTicket?.qrSignature || null,
    teamCode: claimed.teamCode,
    leaderAccessToken: updatedTeam?.leaderAccessToken || null,
  };
}

export async function verifyAndSyncPaymentStatus(opts: {
  db: Db;
  merchantOrderId: string;
  baseUrl: string;
}): Promise<{
  ok: boolean;
  status: string;
  payment?: PaymentDoc | null;
  ticketId?: string | null;
  qrSignature?: string | null;
  teamCode?: string | null;
  leaderAccessToken?: string | null;
  error?: string;
}> {
  const { db, merchantOrderId, baseUrl } = opts;
  const payment = await db
    .collection<PaymentDoc>('payments')
    .findOne({ merchantOrderId });

  if (!payment) {
    return { ok: false, status: 'NOT_FOUND', error: 'Order not found.' };
  }

  if (payment.status === 'COMPLETED' && payment.finalizedAt) {
    const team = await db
      .collection<TeamDoc>('teams')
      .findOne({ teamCode: payment.teamCode });
    const ticket = payment.finalizedTicketId
      ? await db
          .collection<ParticipantDoc>('participants')
          .findOne({ ticketId: payment.finalizedTicketId })
      : null;

    return {
      ok: true,
      status: 'COMPLETED',
      payment,
      ticketId: ticket?.ticketId || payment.finalizedTicketId || null,
      qrSignature: ticket?.qrSignature || null,
      teamCode: payment.teamCode,
      leaderAccessToken: team?.leaderAccessToken || null,
    };
  }

  if (payment.status === 'FAILED' || payment.status === 'EXPIRED') {
    return {
      ok: true,
      status: payment.status,
      payment,
      teamCode: payment.teamCode,
      error: payment.failureReason || 'Payment was not completed.',
    };
  }

  if (payment.providerMode !== 'razorpay' || !payment.razorpayOrderId) {
    return {
      ok: true,
      status: payment.status,
      payment,
      teamCode: payment.teamCode,
      error:
        payment.providerMode !== 'razorpay'
          ? 'This order belongs to a retired payment gateway.'
          : undefined,
    };
  }

  const cfg = await getEffectiveIntegrations(db);
  const remote = await fetchRazorpayOrderPaymentStatus(
    payment.razorpayOrderId,
    {
      keyId: cfg.razorpayKeyId,
      keySecret: cfg.razorpayKeySecret,
    }
  );

  if (remote.state === 'COMPLETED') {
    if (
      typeof remote.amountPaise === 'number' &&
      remote.amountPaise !== payment.amountPaise
    ) {
      const reason = `Payment amount mismatch: expected ${payment.amountPaise} paise, received ${remote.amountPaise} paise.`;
      const updated = await db
        .collection<PaymentDoc>('payments')
        .findOneAndUpdate(
          { merchantOrderId, status: { $in: ['INITIATED', 'PENDING'] } },
          {
            $set: {
              status: 'FAILED',
              failureReason: reason,
              razorpayPaymentId: remote.razorpayPaymentId || null,
              updatedAt: new Date(),
            },
            $push: {
              webhookEvents: {
                receivedAt: new Date(),
                source: 'status_poll',
                status: 'AMOUNT_MISMATCH',
                raw: remote.raw,
              },
            },
          },
          { returnDocument: 'after' }
        );
      return {
        ok: true,
        status: 'FAILED',
        payment: updated || payment,
        teamCode: payment.teamCode,
        error: reason,
      };
    }

    const finalized = await finalizeConfirmedPayment({
      db,
      merchantOrderId,
      razorpayPaymentId: remote.razorpayPaymentId,
      paymentMethodDetail: remote.paymentMode,
      baseUrl,
      source: 'status_poll',
      rawEvent: remote.raw,
    });
    return {
      ok: finalized.ok,
      status: finalized.ok
        ? 'COMPLETED'
        : finalized.payment?.status || 'FAILED',
      payment: finalized.payment,
      ticketId: finalized.ticketId,
      qrSignature: finalized.qrSignature,
      teamCode: finalized.teamCode,
      leaderAccessToken: finalized.leaderAccessToken,
      error: finalized.error,
    };
  }

  if (remote.state === 'FAILED') {
    const defaultReason = 'Payment failed at Razorpay.';
    const updated = await db
      .collection<PaymentDoc>('payments')
      .findOneAndUpdate(
        { merchantOrderId, status: { $in: ['INITIATED', 'PENDING'] } },
        {
          $set: {
            status: 'FAILED',
            failureReason: remote.error || defaultReason,
            razorpayPaymentId: remote.razorpayPaymentId || null,
            updatedAt: new Date(),
          },
          $push: {
            webhookEvents: {
              receivedAt: new Date(),
              source: 'status_poll',
              status: 'FAILED',
              raw: remote.raw,
            },
          },
        },
        { returnDocument: 'after' }
      );
    return {
      ok: true,
      status: 'FAILED',
      payment: updated || payment,
      teamCode: payment.teamCode,
      error: remote.error || defaultReason,
    };
  }

  await db
    .collection<PaymentDoc>('payments')
    .updateOne(
      { merchantOrderId, status: 'INITIATED' },
      { $set: { status: 'PENDING', updatedAt: new Date() } }
    );

  return {
    ok: true,
    status: 'PENDING',
    payment,
    teamCode: payment.teamCode,
  };
}
