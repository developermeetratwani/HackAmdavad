import { Db } from 'mongodb';
import {
  syncParticipantToFirebase,
  syncPaymentToFirebase,
  syncTeamToFirebase,
} from '@/lib/firebase-sync';
import {
  ParticipantDoc,
  PaymentDoc,
  PaymentRefundEntry,
  PaymentStatus,
  TeamDoc,
} from '@/types/registration';

export interface ApplyRefundInput {
  db: Db;
  payment: PaymentDoc;
  refundId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  status: 'pending' | 'processed' | 'failed';
  reason?: string | null;
  speedProcessed?: string | null;
  rrn?: string | null;
  createdAt?: Date;
  source: 'admin_console' | 'razorpay_webhook' | 'razorpay_sync';
}

export interface ApplyRefundResult {
  duplicate: boolean;
  payment: PaymentDoc | null;
  team: TeamDoc | null;
  nextPaymentStatus: PaymentStatus;
  refundStatus: 'pending' | 'processed' | 'failed' | null;
  totalRefundedPaise: number;
  totalRefundedInr: number;
  pendingRefundPaise: number;
}

export function getPaymentRefundTotals(
  payment: Pick<PaymentDoc, 'refunds' | 'refundAmountPaise' | 'refundStatus'>
): {
  processedPaise: number;
  pendingPaise: number;
  hasFailedOnly: boolean;
  latestRefund: PaymentRefundEntry | null;
} {
  const entries = Array.isArray(payment.refunds) ? payment.refunds : [];
  if (entries.length > 0) {
    let processedPaise = 0;
    let pendingPaise = 0;
    let failedCount = 0;
    for (const r of entries) {
      if (r.status === 'processed')
        processedPaise += Math.max(0, r.amountPaise || 0);
      else if (r.status === 'pending')
        pendingPaise += Math.max(0, r.amountPaise || 0);
      else if (r.status === 'failed') failedCount += 1;
    }
    const sorted = [...entries].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );
    return {
      processedPaise,
      pendingPaise,
      hasFailedOnly:
        processedPaise === 0 && pendingPaise === 0 && failedCount > 0,
      latestRefund: sorted[0] || null,
    };
  }

  const fallbackPaise = Math.max(0, payment.refundAmountPaise || 0);
  if (payment.refundStatus === 'processed') {
    return {
      processedPaise: fallbackPaise,
      pendingPaise: 0,
      hasFailedOnly: false,
      latestRefund: null,
    };
  }
  if (payment.refundStatus === 'pending') {
    return {
      processedPaise: 0,
      pendingPaise: fallbackPaise,
      hasFailedOnly: false,
      latestRefund: null,
    };
  }
  return {
    processedPaise: 0,
    pendingPaise: 0,
    hasFailedOnly: payment.refundStatus === 'failed',
    latestRefund: null,
  };
}

export async function applyRazorpayRefundToDb(
  input: ApplyRefundInput
): Promise<ApplyRefundResult> {
  const { db, payment, refundId, razorpayPaymentId, status, source } = input;
  const now = new Date();
  const safeAmountPaise = Math.max(0, Math.round(input.amountPaise));
  const safeAmountInr = Math.round(safeAmountPaise / 100);

  const existingEntries: PaymentRefundEntry[] = Array.isArray(payment.refunds)
    ? [...payment.refunds]
    : [];

  // Backfill legacy single-refund fields into refunds[] so multiple refunds stay accurate
  if (
    existingEntries.length === 0 &&
    payment.refundId &&
    payment.refundId !== refundId &&
    payment.refundStatus
  ) {
    existingEntries.push({
      refundId: payment.refundId,
      amountPaise: payment.refundAmountPaise || 0,
      amountInr:
        payment.refundAmountInr ??
        Math.round((payment.refundAmountPaise || 0) / 100),
      status: payment.refundStatus,
      reason: null,
      speedProcessed: null,
      rrn: null,
      source: 'razorpay_sync',
      createdAt: payment.refundedAt ? new Date(payment.refundedAt) : now,
      processedAt:
        payment.refundStatus === 'processed' && payment.refundedAt
          ? new Date(payment.refundedAt)
          : null,
      updatedAt: now,
    });
  }

  const idx = existingEntries.findIndex((r) => r.refundId === refundId);
  const existingEntry = idx >= 0 ? existingEntries[idx] : null;

  // Don't regress a processed refund back to pending or failed on out-of-order webhooks
  if (
    existingEntry?.status === 'processed' &&
    (status === 'pending' || status === 'failed')
  ) {
    const totals = getPaymentRefundTotals({ refunds: existingEntries });
    return {
      duplicate: true,
      payment,
      team: null,
      nextPaymentStatus: payment.status,
      refundStatus: payment.refundStatus ?? 'processed',
      totalRefundedPaise: totals.processedPaise,
      totalRefundedInr: Math.round(totals.processedPaise / 100),
      pendingRefundPaise: totals.pendingPaise,
    };
  }

  const duplicate =
    Boolean(existingEntry) &&
    existingEntry?.status === status &&
    (existingEntry?.rrn || null) ===
      (input.rrn || existingEntry?.rrn || null) &&
    (existingEntry?.speedProcessed || null) ===
      (input.speedProcessed || existingEntry?.speedProcessed || null) &&
    (existingEntry?.amountPaise || 0) === safeAmountPaise;

  const nextEntry: PaymentRefundEntry = {
    refundId,
    amountPaise: safeAmountPaise,
    amountInr: safeAmountInr,
    status,
    reason: input.reason ?? existingEntry?.reason ?? null,
    speedProcessed:
      input.speedProcessed ?? existingEntry?.speedProcessed ?? null,
    rrn: input.rrn ?? existingEntry?.rrn ?? null,
    source: existingEntry?.source ?? source,
    createdAt: existingEntry?.createdAt
      ? new Date(existingEntry.createdAt)
      : input.createdAt || now,
    processedAt:
      status === 'processed'
        ? existingEntry?.processedAt
          ? new Date(existingEntry.processedAt)
          : now
        : (existingEntry?.processedAt ?? null),
    updatedAt: now,
  };

  if (idx >= 0) existingEntries[idx] = nextEntry;
  else existingEntries.push(nextEntry);

  const totals = getPaymentRefundTotals({ refunds: existingEntries });
  const totalRefundedPaise = totals.processedPaise;
  const totalRefundedInr = Math.round(totalRefundedPaise / 100);
  const pendingRefundPaise = totals.pendingPaise;

  const isFullRefund =
    payment.amountPaise > 0 && totalRefundedPaise >= payment.amountPaise;
  const isPartialRefund =
    totalRefundedPaise > 0 && totalRefundedPaise < payment.amountPaise;

  let nextPaymentStatus: PaymentStatus = payment.status;
  if (isFullRefund) {
    nextPaymentStatus = 'REFUNDED';
  } else if (isPartialRefund) {
    nextPaymentStatus = 'PARTIALLY_REFUNDED';
  }

  const nextRefundStatus: 'pending' | 'processed' | 'failed' | null =
    pendingRefundPaise > 0
      ? 'pending'
      : totalRefundedPaise > 0
        ? 'processed'
        : totals.hasFailedOnly
          ? 'failed'
          : null;

  const updatedPayment = await db
    .collection<PaymentDoc>('payments')
    .findOneAndUpdate(
      { merchantOrderId: payment.merchantOrderId },
      {
        $set: {
          status: nextPaymentStatus,
          razorpayPaymentId: payment.razorpayPaymentId || razorpayPaymentId,
          refundId,
          refundStatus: nextRefundStatus,
          refundAmountPaise:
            totalRefundedPaise > 0 ? totalRefundedPaise : pendingRefundPaise,
          refundAmountInr:
            totalRefundedPaise > 0
              ? totalRefundedInr
              : Math.round(pendingRefundPaise / 100),
          ...(totalRefundedPaise > 0
            ? { refundedAt: payment.refundedAt || now }
            : {}),
          refunds: existingEntries,
          updatedAt: now,
        },
        ...(!duplicate
          ? {
              $push: {
                webhookEvents: {
                  receivedAt: now,
                  source,
                  status: `REFUND_${status.toUpperCase()}`,
                  raw: {
                    refundId,
                    paymentId: razorpayPaymentId,
                    amountPaise: safeAmountPaise,
                    rrn: nextEntry.rrn || null,
                    reason: nextEntry.reason || null,
                  },
                },
              },
            }
          : {}),
      },
      { returnDocument: 'after' }
    );

  const participantFilter = {
    $or: [
      { razorpayPaymentId },
      { paymentOrderId: payment.merchantOrderId },
      { merchantOrderId: payment.merchantOrderId },
    ],
  };

  if (isFullRefund || isPartialRefund) {
    await db
      .collection<ParticipantDoc>('participants')
      .updateMany(participantFilter, {
        $set: {
          paymentStatus: isFullRefund ? 'refunded' : 'partially_refunded',
          refundId,
          refundAmountInr: totalRefundedInr,
          refundedAt: payment.refundedAt || now,
          updatedAt: now,
        },
      });
  }

  // Recompute team-level refund summary from all payments for this team (prevents double counting)
  const teamPayments = await db
    .collection<PaymentDoc>('payments')
    .find({ teamCode: payment.teamCode })
    .toArray();

  let teamProcessedPaise = 0;
  let teamPendingPaise = 0;
  let teamPaidPaise = 0;
  const teamRefundIdSet = new Set<string>();
  let leaderRegFullyRefunded = false;

  for (const tp of teamPayments) {
    if (
      tp.status === 'COMPLETED' ||
      tp.status === 'PARTIALLY_REFUNDED' ||
      tp.status === 'REFUNDED'
    ) {
      teamPaidPaise += tp.amountPaise || 0;
    }
    const tTotals = getPaymentRefundTotals(tp);
    teamProcessedPaise += tTotals.processedPaise;
    teamPendingPaise += tTotals.pendingPaise;
    if (tp.refundId) teamRefundIdSet.add(tp.refundId);
    for (const r of tp.refunds || []) {
      teamRefundIdSet.add(r.refundId);
    }
    if (tp.purpose === 'team_registration' && tp.status === 'REFUNDED') {
      leaderRegFullyRefunded = true;
    }
  }

  const teamRefundedInr = Math.round(teamProcessedPaise / 100);
  const teamRefundStatus: TeamDoc['refundStatus'] =
    teamPaidPaise > 0 && teamProcessedPaise >= teamPaidPaise
      ? 'refunded'
      : teamProcessedPaise > 0
        ? 'partially_refunded'
        : teamPendingPaise > 0
          ? 'pending'
          : 'none';

  const updatedTeam = await db.collection<TeamDoc>('teams').findOneAndUpdate(
    { teamCode: payment.teamCode },
    {
      $set: {
        refundStatus: teamRefundStatus,
        refundIds: Array.from(teamRefundIdSet),
        refundedAmountInr: teamRefundedInr,
        ...(teamRefundStatus === 'refunded' || leaderRegFullyRefunded
          ? { status: 'cancelled' }
          : {}),
        updatedAt: now,
      },
    },
    { returnDocument: 'after' }
  );

  const updatedParticipants =
    isFullRefund || isPartialRefund
      ? await db
          .collection<ParticipantDoc>('participants')
          .find(participantFilter)
          .toArray()
      : [];

  await Promise.allSettled([
    ...(updatedPayment ? [syncPaymentToFirebase(updatedPayment)] : []),
    ...(updatedTeam ? [syncTeamToFirebase(updatedTeam)] : []),
    ...updatedParticipants.map((p) => syncParticipantToFirebase(p)),
  ]);

  return {
    duplicate,
    payment: updatedPayment,
    team: updatedTeam,
    nextPaymentStatus,
    refundStatus: nextRefundStatus,
    totalRefundedPaise,
    totalRefundedInr,
    pendingRefundPaise,
  };
}
