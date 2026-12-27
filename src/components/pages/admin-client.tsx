'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DashboardSkeleton, Skeleton } from '@/components/ui/skeleton';
import { usePrizePool } from '@/components/providers/prize-pool-provider';
import { DEFAULT_PRIZE_POOL_LABEL, formatPrizePoolInr } from '@/lib/prize-pool';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  Eye,
  Gift,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  MessageSquareHeart,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { AmdavadLogo } from '@/components/artwork/AmdavadLogo';
import { RevenuePieChart } from '@/components/admin/revenue-pie-chart';
import Button from '@/components/ui/button';
import { EVENT_CONFIG } from '@/config/event';
import { tracksConfig } from '@/config/tracks';
import {
  ADMIN_EMAIL_SENDERS,
  EmailProviderMode,
  LeadStatus,
  PaymentGatewayMode,
  RazorpayEnv,
  VolunteerDiscountType,
} from '@/types/registration';

interface AdminStats {
  totalTeams: number;
  soloTeams: number;
  totalParticipants: number;
  totalRevenueInr: number;
  grossRevenueInr: number;
  refundedAmountInr: number;
  pendingRefundAmountInr: number;
  pendingPaymentsAmountInr: number;
  failedPaymentsAmountInr: number;
  completedPaymentsCount: number;
  pendingPaymentsCount: number;
  failedPaymentsCount: number;
  refundedPaymentsCount: number;
  partiallyRefundedPaymentsCount: number;
  pendingRefundsCount: number;
  checkedInCount: number;
  interestCount: number;
  sponsorCount: number;
  referredTeamsCount: number;
  tshirtCounts: Record<string, number>;
  dietaryCounts: Record<string, number>;
  trackCounts: Record<string, number>;
}

interface AdminTeam {
  teamCode: string;
  teamName: string;
  participationType: string;
  paymentModel: string;
  maxTeamSize: number;
  paidSeats: number;
  claimedSeats: number;
  allowSelfPayJoin?: boolean;
  trackId?: string;
  trackTitle: string;
  projectTitle: string;
  referralCode?: string;
  volunteerName?: string;
  totalDiscountInr?: number;
  refundStatus?: 'none' | 'pending' | 'partially_refunded' | 'refunded';
  refundIds?: string[];
  refundedAmountInr?: number;
  merchantOrderId?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  razorpayPaymentIds?: string[];
  status?: 'confirmed' | 'cancelled';
  leader: {
    name: string;
    email: string;
    phone: string;
    whatsappNumber: string;
    organization: string;
    city: string;
    state: string;
  };
  totalPaidAmountInr: number;
  createdAt: string;
}

interface AdminInterestLead {
  id: string;
  name: string;
  email: string;
  profileType: string;
  organization: string;
  professionRole: string;
  status: LeadStatus;
  adminNotes: string;
  createdAt: string;
}

interface AdminSponsorEnquiry {
  id: string;
  contactName: string;
  organization: string;
  email: string;
  phone: string;
  tier: string;
  howToHelp: string;
  status: LeadStatus;
  adminNotes: string;
  createdAt: string;
}

interface AdminParticipant {
  ticketId: string;
  qrSignature: string;
  teamCode: string;
  teamName: string;
  role: string;
  seatNumber: number;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  degreeOrRole: string;
  tshirtSize: string;
  dietaryPreference: string;
  paymentStatus: string;
  ticketAmountInr: number;
  referralCode?: string;
  checkedIn: boolean;
  confirmationEmailSent: boolean;
}

interface AdminPaymentRefund {
  refundId: string;
  amountPaise: number;
  amountInr: number;
  status: 'pending' | 'processed' | 'failed';
  reason?: string | null;
  speedProcessed?: string | null;
  rrn?: string | null;
  source?: string;
  createdAt?: string;
  processedAt?: string | null;
}

interface AdminPayment {
  merchantOrderId: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  purpose: string;
  teamCode: string;
  payerName: string;
  payerEmail: string;
  seatsPurchased: number;
  amountInr: number;
  amountPaise?: number;
  providerMode: string;
  providerEnv: string;
  status: string;
  paymentMethodDetail: string | null;
  refundId?: string | null;
  refundStatus?: 'pending' | 'processed' | 'failed' | null;
  refundAmountPaise?: number;
  refundAmountInr?: number;
  refundedAt?: string | null;
  refunds?: AdminPaymentRefund[];
  createdAt: string;
}

interface AdminEmailLog {
  _id: string;
  to: string;
  from?: string;
  replyTo?: string;
  subject: string;
  type: string;
  teamCode?: string;
  ticketId?: string;
  provider: string;
  status: string;
  error?: string | null;
  htmlBody: string;
  createdAt: string;
}

interface MaskedSettings {
  paymentMode: PaymentGatewayMode;
  razorpayEnv: RazorpayEnv;
  razorpayKeyId: string;
  hasRazorpayKeySecret: boolean;
  razorpayKeySecretMasked: string;
  emailProvider: EmailProviderMode;
  resolvedEmailProvider: string;
  emailFrom: string;
  hasResendApiKey: boolean;
  resendApiKeyMasked: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  hasSmtpPass: boolean;
  smtpPassMasked: string;
  registrationOpen: boolean;
  ticketPriceInr: number;
  maxTeamSize: number;
  eventDatesText: string;
  venueText: string;
  prizePoolLabel?: string;
  allowVolunteerSelfSignup?: boolean;
}

interface AdminVolunteerRow {
  code: string;
  name: string;
  email: string;
  phone: string;
  organization: string;
  roleTitle: string;
  city?: string;
  availability?: string;
  motivation?: string;
  discountType: VolunteerDiscountType;
  discountValue: number;
  discountLabel: string;
  active: boolean;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  linkClicks: number;
  createdBy: string;
  createdAt: string;
  referredTeamsCount: number;
  referredParticipantsCount: number;
  referredRevenueInr: number;
  totalDiscountGivenInr: number;
}

type TabId =
  | 'overview'
  | 'teams'
  | 'participants'
  | 'volunteers'
  | 'leads'
  | 'compose'
  | 'payments'
  | 'keys';

export function AdminClient() {
  const [sessionLoading, setSessionLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [setupAllowed, setSetupAllowed] = useState(false);
  const [passkey, setPasskey] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<TabId>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [exportDataset, setExportDataset] = useState('participants');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [participants, setParticipants] = useState<AdminParticipant[]>([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [emailLogs, setEmailLogs] = useState<AdminEmailLog[]>([]);
  const [portalUsers, setPortalUsers] = useState<
    Array<{
      email: string;
      name: string;
      organization: string;
      profileType: string;
      createdAt: string;
    }>
  >([]);
  const [volunteers, setVolunteers] = useState<AdminVolunteerRow[]>([]);
  const [interestLeads, setInterestLeads] = useState<AdminInterestLead[]>([]);
  const [sponsorEnquiries, setSponsorEnquiries] = useState<
    AdminSponsorEnquiry[]
  >([]);
  const [settings, setSettings] = useState<MaskedSettings | null>(null);

  const { setPrizePoolLabel: setGlobalPrizePool } = usePrizePool();
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [allowVolunteerSelfSignup, setAllowVolunteerSelfSignup] =
    useState(true);
  const [ticketPriceInr, setTicketPriceInr] = useState(150);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [eventDatesText, setEventDatesText] = useState('');
  const [venueText, setVenueText] = useState('');
  const [prizePoolInput, setPrizePoolInput] = useState(
    DEFAULT_PRIZE_POOL_LABEL
  );

  const [savingKeys, setSavingKeys] = useState(false);
  const [keysStatus, setKeysStatus] = useState<string | null>(null);

  // Volunteer creation & management state
  const [volName, setVolName] = useState('');
  const [volEmail, setVolEmail] = useState('');
  const [volPhone, setVolPhone] = useState('');
  const [volOrg, setVolOrg] = useState('');
  const [volRole, setVolRole] = useState('Campus Ambassador');
  const [volCode, setVolCode] = useState('');
  const [volPin, setVolPin] = useState('');
  const [volDiscountType, setVolDiscountType] =
    useState<VolunteerDiscountType>('none');
  const [volDiscountValue, setVolDiscountValue] = useState('0');
  const [volSubmitting, setVolSubmitting] = useState(false);
  const [volMessage, setVolMessage] = useState<string | null>(null);
  const [copiedVolCode, setCopiedVolCode] = useState<string | null>(null);

  const volEditDialogRef = useRef<HTMLDialogElement | null>(null);
  const [editingVol, setEditingVol] = useState<AdminVolunteerRow | null>(null);
  const [editDiscountType, setEditDiscountType] =
    useState<VolunteerDiscountType>('none');
  const [editDiscountValue, setEditDiscountValue] = useState('0');
  const [editNewPin, setEditNewPin] = useState('');
  const [editVolSaving, setEditVolSaving] = useState(false);

  // Admin Team Edit Modal state
  const teamEditDialogRef = useRef<HTMLDialogElement | null>(null);
  const [editingTeam, setEditingTeam] = useState<AdminTeam | null>(null);
  const [editTeamTrackId, setEditTeamTrackId] = useState('');
  const [editTeamProjectTitle, setEditTeamProjectTitle] = useState('');
  const [editTeamMaxSize, setEditTeamMaxSize] = useState(4);
  const [editTeamSelfPay, setEditTeamSelfPay] = useState(false);
  const [editTeamSaving, setEditTeamSaving] = useState(false);
  const [teamActionMsg, setTeamActionMsg] = useState<string | null>(null);

  // Leads management feedback state
  const [leadsMessage, setLeadsMessage] = useState<string | null>(null);

  // Native <dialog> for HTML email preview
  const previewDialogRef = useRef<HTMLDialogElement | null>(null);
  const [previewEmail, setPreviewEmail] = useState<AdminEmailLog | null>(null);

  // Refund & Payment tracking state
  type PaymentFilterId =
    'all' | 'net' | 'refunded' | 'pending_refund' | 'pending' | 'failed';
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilterId>('all');
  const [paymentFeedback, setPaymentFeedback] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [syncingAllRefunds, setSyncingAllRefunds] = useState(false);

  const refundDialogRef = useRef<HTMLDialogElement | null>(null);
  const [refundCandidates, setRefundCandidates] = useState<AdminPayment[]>([]);
  const [refundTarget, setRefundTarget] = useState<AdminPayment | null>(null);
  const [refundType, setRefundType] = useState<'full' | 'partial'>('full');
  const [refundAmountInput, setRefundAmountInput] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundSpeed, setRefundSpeed] = useState<'normal' | 'optimum'>(
    'normal'
  );
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundDialogError, setRefundDialogError] = useState<string | null>(
    null
  );

  // Compose Email state
  const [composeFrom, setComposeFrom] = useState(
    ADMIN_EMAIL_SENDERS[0]?.email || 'meet@amdavadhacks.com'
  );
  const [composeFromName, setComposeFromName] = useState(
    ADMIN_EMAIL_SENDERS[0]?.defaultName || 'Meet Ratwani — Amdavad Hacks'
  );
  const [composeReplyTo, setComposeReplyTo] = useState('');
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeMessage, setComposeMessage] = useState('');
  const [composeSending, setComposeSending] = useState(false);
  const [composeStatus, setComposeStatus] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [composeToError, setComposeToError] = useState<string | null>(null);
  const [composeSubjectError, setComposeSubjectError] = useState<string | null>(
    null
  );
  const [composeMessageError, setComposeMessageError] = useState<string | null>(
    null
  );
  const composeToRef = useRef<HTMLInputElement | null>(null);
  const composeSubjectRef = useRef<HTMLInputElement | null>(null);
  const composeMessageRef = useRef<HTMLTextAreaElement | null>(null);

  const loadAllAdminData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [overviewRes, settingsRes, volunteersRes, leadsRes] =
        await Promise.all([
          fetch('/api/admin/overview'),
          fetch('/api/admin/settings'),
          fetch('/api/admin/volunteers'),
          fetch('/api/admin/leads'),
        ]);

      if (overviewRes.ok) {
        const ov = (await overviewRes.json()) as {
          stats: AdminStats;
          teams: AdminTeam[];
          participants: AdminParticipant[];
          payments: AdminPayment[];
          emailLogs: AdminEmailLog[];
          users?: Array<{
            email: string;
            name: string;
            organization: string;
            profileType: string;
            createdAt: string;
          }>;
        };
        setStats(ov.stats);
        setTeams(ov.teams);
        setParticipants(ov.participants);
        setPayments(ov.payments);
        setEmailLogs(ov.emailLogs);
        if (ov.users) setPortalUsers(ov.users);
      }

      if (volunteersRes.ok) {
        const vl = (await volunteersRes.json()) as {
          ok?: boolean;
          volunteers?: AdminVolunteerRow[];
        };
        if (vl.volunteers) {
          setVolunteers(vl.volunteers);
        }
      }

      if (leadsRes.ok) {
        const ld = (await leadsRes.json()) as {
          ok?: boolean;
          interestLeads?: AdminInterestLead[];
          sponsorEnquiries?: AdminSponsorEnquiry[];
        };
        if (ld.interestLeads) setInterestLeads(ld.interestLeads);
        if (ld.sponsorEnquiries) setSponsorEnquiries(ld.sponsorEnquiries);
      }

      if (settingsRes.ok) {
        const st = (await settingsRes.json()) as { settings: MaskedSettings };
        const s = st.settings;
        setSettings(s);
        setRegistrationOpen(s.registrationOpen);
        setAllowVolunteerSelfSignup(s.allowVolunteerSelfSignup ?? true);
        setTicketPriceInr(s.ticketPriceInr);
        setMaxTeamSize(s.maxTeamSize);
        setEventDatesText(s.eventDatesText);
        setVenueText(s.venueText);
        if (s.prizePoolLabel) {
          setPrizePoolInput(s.prizePoolLabel);
          setGlobalPrizePool(s.prizePoolLabel);
        }
      }
    } finally {
      setDataLoading(false);
    }
  }, [setGlobalPrizePool]);

  useEffect(() => {
    fetch('/api/admin/auth')
      .then(
        (r) =>
          r.json() as Promise<{
            authenticated?: boolean;
            adminConfigured?: boolean;
            setupAllowed?: boolean;
          }>
      )
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        setAdminConfigured(Boolean(d.adminConfigured));
        setSetupAllowed(Boolean(d.setupAllowed));
        if (d.authenticated) {
          setDataLoading(true);
          loadAllAdminData();
        }
      })
      .finally(() => setSessionLoading(false));
  }, [loadAllAdminData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: adminConfigured ? 'login' : 'setup',
          passkey,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Authentication failed.');
      } else {
        setAuthenticated(true);
        setAdminConfigured(true);
        setPasskey('');
        await loadAllAdminData();
      }
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setAuthenticated(false);
  };

  const handleToggleCheckin = async (ticketId: string, nextState: boolean) => {
    const res = await fetch('/api/admin/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId, checkedIn: nextState }),
    });
    if (res.ok) {
      await loadAllAdminData();
    }
  };

  const handleSaveKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKeys(true);
    setKeysStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationOpen,
          allowVolunteerSelfSignup,
          ticketPriceInr,
          maxTeamSize,
          eventDatesText,
          venueText,
          prizePoolLabel: prizePoolInput,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        settings?: MaskedSettings;
        error?: string;
      };
      if (!res.ok || !json.settings) {
        setKeysStatus(json.error || 'Unable to save settings.');
      } else {
        setSettings(json.settings);
        if (json.settings.prizePoolLabel) {
          setPrizePoolInput(json.settings.prizePoolLabel);
          setGlobalPrizePool(json.settings.prizePoolLabel);
        }
        setKeysStatus('Event settings saved successfully.');
      }
    } catch {
      setKeysStatus('Network error saving settings.');
    } finally {
      setSavingKeys(false);
    }
  };

  const handleCreateVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    setVolSubmitting(true);
    setVolMessage(null);
    try {
      const res = await fetch('/api/admin/volunteers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: volName.trim(),
          email: volEmail.trim(),
          phone: volPhone.trim(),
          organization: volOrg.trim() || 'Amdavad Hacks Volunteer',
          roleTitle: volRole.trim() || 'Campus Ambassador',
          code: volCode.trim().toUpperCase(),
          pin: volPin,
          discountType: volDiscountType,
          discountValue: Number(volDiscountValue) || 0,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        volunteers?: AdminVolunteerRow[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setVolMessage(json.error || 'Could not create volunteer code.');
      } else {
        if (json.volunteers) setVolunteers(json.volunteers);
        setVolName('');
        setVolEmail('');
        setVolPhone('');
        setVolOrg('');
        setVolCode('');
        setVolPin('');
        setVolDiscountType('none');
        setVolDiscountValue('0');
        setVolMessage('Volunteer affiliate & coupon code created!');
      }
    } catch {
      setVolMessage('Network error creating volunteer code.');
    } finally {
      setVolSubmitting(false);
    }
  };

  const handleToggleVolunteerActive = async (v: AdminVolunteerRow) => {
    setVolMessage(null);
    const res = await fetch('/api/admin/volunteers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: v.code, active: !v.active }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      volunteers?: AdminVolunteerRow[];
      error?: string;
    };
    if (res.ok && json.volunteers) {
      setVolunteers(json.volunteers);
    } else if (json.error) {
      setVolMessage(json.error);
    }
  };

  const handleReviewVolunteer = async (
    v: AdminVolunteerRow,
    approvalStatus: 'approved' | 'rejected'
  ) => {
    setVolMessage(null);
    const res = await fetch('/api/admin/volunteers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: v.code, approvalStatus }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      volunteers?: AdminVolunteerRow[];
      error?: string;
    };
    if (res.ok && json.volunteers) {
      setVolunteers(json.volunteers);
      setVolMessage(
        approvalStatus === 'approved'
          ? `Approved ${v.name} (${v.code}) — their referral link & QR dashboard are now live and welcome email sent.`
          : `Rejected application for ${v.name} (${v.code}).`
      );
    } else if (json.error) {
      setVolMessage(json.error);
    }
  };

  const openEditVolunteer = (v: AdminVolunteerRow) => {
    setEditingVol(v);
    setEditDiscountType(v.discountType);
    setEditDiscountValue(String(v.discountValue));
    setEditNewPin('');
    volEditDialogRef.current?.showModal();
  };

  const handleUpdateVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVol) return;
    setEditVolSaving(true);
    setVolMessage(null);
    try {
      const payload: Record<string, unknown> = {
        code: editingVol.code,
        discountType: editDiscountType,
        discountValue: Number(editDiscountValue) || 0,
      };
      if (editNewPin.trim()) {
        payload.newPin = editNewPin.trim();
      }
      const res = await fetch('/api/admin/volunteers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        volunteers?: AdminVolunteerRow[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setVolMessage(json.error || 'Unable to update volunteer.');
      } else {
        if (json.volunteers) setVolunteers(json.volunteers);
        setVolMessage(`Updated ${editingVol.code}.`);
        volEditDialogRef.current?.close();
      }
    } catch {
      setVolMessage('Network error updating volunteer.');
    } finally {
      setEditVolSaving(false);
    }
  };

  const handleCopyVolunteerLink = async (code: string) => {
    try {
      const url = `${window.location.origin}/r/${encodeURIComponent(code)}`;
      await navigator.clipboard.writeText(url);
      setCopiedVolCode(code);
      setTimeout(() => setCopiedVolCode(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDeleteVolunteer = async (v: AdminVolunteerRow) => {
    if (v.referredTeamsCount > 0) {
      setVolMessage(
        `Cannot delete ${v.code} because ${v.referredTeamsCount} confirmed team(s) are attributed to it. Use Active/Paused instead.`
      );
      return;
    }
    setVolMessage(null);
    const res = await fetch(
      `/api/admin/volunteers?code=${encodeURIComponent(v.code)}`,
      { method: 'DELETE' }
    );
    const json = (await res.json()) as {
      ok?: boolean;
      volunteers?: AdminVolunteerRow[];
      error?: string;
    };
    if (!res.ok) {
      setVolMessage(json.error || `Unable to delete ${v.code}.`);
    } else if (json.volunteers) {
      setVolunteers(json.volunteers);
      setVolMessage(`Deleted volunteer code ${v.code}.`);
    }
  };

  const openEditTeam = (t: AdminTeam) => {
    setEditingTeam(t);
    setEditTeamTrackId(t.trackId || tracksConfig.tracks[0]?.id || 'ai');
    setEditTeamProjectTitle(t.projectTitle || '');
    setEditTeamMaxSize(t.maxTeamSize);
    setEditTeamSelfPay(Boolean(t.allowSelfPayJoin));
    teamEditDialogRef.current?.showModal();
  };

  const handleSaveAdminTeam = async (
    e: React.FormEvent,
    regenerateInvite = false
  ) => {
    e.preventDefault();
    if (!editingTeam) return;
    setEditTeamSaving(true);
    setTeamActionMsg(null);
    try {
      const res = await fetch('/api/admin/teams', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamCode: editingTeam.teamCode,
          trackId: editTeamTrackId,
          projectTitle: editTeamProjectTitle.trim(),
          maxTeamSize: editTeamMaxSize,
          allowSelfPayJoin: editTeamSelfPay,
          regenerateInvite,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setTeamActionMsg(json.error || 'Unable to update team.');
      } else {
        setTeamActionMsg(
          regenerateInvite
            ? `Regenerated invite link and updated ${editingTeam.teamCode}.`
            : `Updated team ${editingTeam.teamCode}.`
        );
        teamEditDialogRef.current?.close();
        await loadAllAdminData();
      }
    } catch {
      setTeamActionMsg('Network error updating team.');
    } finally {
      setEditTeamSaving(false);
    }
  };

  const handleUpdateLead = async (
    kind: 'interest' | 'sponsor',
    id: string,
    payload: { status?: LeadStatus; adminNotes?: string }
  ) => {
    setLeadsMessage(null);
    try {
      const res = await fetch('/api/admin/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, id, ...payload }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setLeadsMessage(json.error || 'Could not update lead.');
      } else {
        setLeadsMessage('Lead record updated.');
        await loadAllAdminData();
      }
    } catch {
      setLeadsMessage('Network error updating lead.');
    }
  };

  const handleDeleteLead = async (kind: 'interest' | 'sponsor', id: string) => {
    setLeadsMessage(null);
    const res = await fetch(
      `/api/admin/leads?kind=${kind}&id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setLeadsMessage('Lead entry removed.');
      await loadAllAdminData();
    } else {
      const json = (await res.json()) as { error?: string };
      setLeadsMessage(json.error || 'Could not remove lead.');
    }
  };

  const handleResendParticipantEmail = async (ticketId: string) => {
    const res = await fetch('/api/admin/emails/resend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId }),
    });
    if (res.ok) {
      await loadAllAdminData();
    }
  };

  const openEmailPreview = (log: AdminEmailLog) => {
    setPreviewEmail(log);
    previewDialogRef.current?.showModal();
  };

  const parseComposeRecipients = (raw: string) =>
    Array.from(
      new Set(
        raw
          .split(/[,;\n]+/)
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean)
      )
    );

  const composeRecipientList = parseComposeRecipients(composeTo);

  const handleComposeFromChange = (nextEmail: string) => {
    setComposeFrom(nextEmail);
    const preset = ADMIN_EMAIL_SENDERS.find((s) => s.email === nextEmail);
    if (preset) {
      setComposeFromName(preset.defaultName);
    }
  };

  const handleFillParticipants = () => {
    const emails = Array.from(
      new Set(
        participants.map((p) => p.email.trim().toLowerCase()).filter(Boolean)
      )
    ).slice(0, 50);
    setComposeTo(emails.join(', '));
    setComposeToError(null);
    setComposeStatus(
      emails.length > 0
        ? {
            kind: 'ok',
            text: `Loaded ${emails.length} unique participant email${emails.length === 1 ? '' : 's'} (max 50 per send).`,
          }
        : { kind: 'error', text: 'No participant emails found yet.' }
    );
  };

  const handleFillTeamLeaders = () => {
    const emails = Array.from(
      new Set(
        teams.map((t) => t.leader.email.trim().toLowerCase()).filter(Boolean)
      )
    ).slice(0, 50);
    setComposeTo(emails.join(', '));
    setComposeToError(null);
    setComposeStatus(
      emails.length > 0
        ? {
            kind: 'ok',
            text: `Loaded ${emails.length} unique team leader email${emails.length === 1 ? '' : 's'} (max 50 per send).`,
          }
        : { kind: 'error', text: 'No team leader emails found yet.' }
    );
  };

  const handleFillPortalUsers = () => {
    const emails = Array.from(
      new Set(
        portalUsers.map((u) => u.email.trim().toLowerCase()).filter(Boolean)
      )
    ).slice(0, 50);
    setComposeTo(emails.join(', '));
    setComposeToError(null);
    setComposeStatus(
      emails.length > 0
        ? {
            kind: 'ok',
            text: `Loaded ${emails.length} signed-up portal account email${emails.length === 1 ? '' : 's'} (max 50 per send).`,
          }
        : { kind: 'error', text: 'No signed-up portal accounts found yet.' }
    );
  };

  const handleFillUnpaidSignups = () => {
    const paidEmails = new Set(
      participants
        .filter(
          (p) =>
            p.paymentStatus === 'paid' ||
            p.paymentStatus === 'covered_by_leader'
        )
        .map((p) => p.email.trim().toLowerCase())
    );
    const unpaid = Array.from(
      new Set(
        [
          ...portalUsers.map((u) => u.email.trim().toLowerCase()),
          ...interestLeads.map((l) => l.email.trim().toLowerCase()),
        ].filter((addr) => addr && !paidEmails.has(addr))
      )
    ).slice(0, 50);
    setComposeTo(unpaid.join(', '));
    setComposeToError(null);
    setComposeStatus(
      unpaid.length > 0
        ? {
            kind: 'ok',
            text: `Loaded ${unpaid.length} unpaid signup/lead email${unpaid.length === 1 ? '' : 's'} (max 50 per send).`,
          }
        : { kind: 'error', text: 'No unpaid signup or lead emails found.' }
    );
  };

  const handleFillInterestLeads = () => {
    const emails = Array.from(
      new Set(
        interestLeads.map((l) => l.email.trim().toLowerCase()).filter(Boolean)
      )
    ).slice(0, 50);
    setComposeTo(emails.join(', '));
    setComposeToError(null);
    setComposeStatus(
      emails.length > 0
        ? {
            kind: 'ok',
            text: `Loaded ${emails.length} early-bird lead email${emails.length === 1 ? '' : 's'} (max 50 per send).`,
          }
        : { kind: 'error', text: 'No early-bird lead emails found yet.' }
    );
  };

  const validateComposeTo = (raw: string): string | null => {
    const list = parseComposeRecipients(raw);
    if (list.length === 0) {
      return 'Enter at least one recipient email address (e.g. you@example.com).';
    }
    if (list.length > 50) {
      return 'Limit is 50 recipients per email to stay inside daily sending limits.';
    }
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const bad = list.filter((addr) => !emailRe.test(addr));
    if (bad.length > 0) {
      return `Invalid email format: ${bad.slice(0, 3).join(', ')}`;
    }
    return null;
  };

  const handleSendCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setComposeStatus(null);

    const toErr = validateComposeTo(composeTo);
    const subjErr = !composeSubject.trim()
      ? 'Enter an email subject line.'
      : null;
    const msgErr = !composeMessage.trim()
      ? 'Enter the message body you want to send.'
      : null;

    setComposeToError(toErr);
    setComposeSubjectError(subjErr);
    setComposeMessageError(msgErr);

    if (toErr) {
      composeToRef.current?.focus();
      return;
    }
    if (subjErr) {
      composeSubjectRef.current?.focus();
      return;
    }
    if (msgErr) {
      composeMessageRef.current?.focus();
      return;
    }

    setComposeSending(true);
    try {
      const res = await fetch('/api/admin/emails/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromEmail: composeFrom,
          fromName: composeFromName.trim(),
          replyTo: composeReplyTo.trim() || undefined,
          to: composeTo,
          subject: composeSubject.trim(),
          message: composeMessage.trim(),
        }),
      });
      const json = (await res.json()) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setComposeStatus({
          kind: 'error',
          text: json.error || 'Failed to send email.',
        });
        return;
      }

      setComposeStatus({
        kind: 'ok',
        text: json.message || 'Email sent successfully!',
      });
      setComposeSubject('');
      setComposeMessage('');
      await loadAllAdminData();
    } catch {
      setComposeStatus({
        kind: 'error',
        text: 'Network error sending email. Please try again.',
      });
    } finally {
      setComposeSending(false);
    }
  };

  const getRefundSummaryForPayment = (pay: AdminPayment) => {
    const paidPaise = pay.amountPaise ?? Math.round((pay.amountInr || 0) * 100);
    const entries = Array.isArray(pay.refunds) ? pay.refunds : [];
    let processedPaise = 0;
    let pendingPaise = 0;
    if (entries.length > 0) {
      for (const r of entries) {
        if (r.status === 'processed') processedPaise += r.amountPaise || 0;
        else if (r.status === 'pending') pendingPaise += r.amountPaise || 0;
      }
    } else if (pay.refundStatus === 'processed') {
      processedPaise =
        pay.refundAmountPaise ?? (pay.refundAmountInr || 0) * 100;
    } else if (pay.refundStatus === 'pending') {
      pendingPaise = pay.refundAmountPaise ?? (pay.refundAmountInr || 0) * 100;
    }
    const remainingPaise = Math.max(
      0,
      paidPaise - processedPaise - pendingPaise
    );
    const canRefund =
      Boolean(
        pay.razorpayPaymentId && pay.razorpayPaymentId.startsWith('pay_')
      ) &&
      (pay.status === 'COMPLETED' || pay.status === 'PARTIALLY_REFUNDED') &&
      remainingPaise >= 100;
    return {
      paidPaise,
      processedPaise,
      pendingPaise,
      remainingPaise,
      processedInr: Math.round(processedPaise / 100),
      pendingInr: Math.round(pendingPaise / 100),
      remainingInr: remainingPaise / 100,
      canRefund,
    };
  };

  const openRefundModalWithPayments = (candidates: AdminPayment[]) => {
    if (candidates.length === 0) return;
    const first = candidates[0];
    const summary = getRefundSummaryForPayment(first);
    setRefundCandidates(candidates);
    setRefundTarget(first);
    setRefundType('full');
    setRefundAmountInput(summary.remainingInr.toFixed(2));
    setRefundReason('');
    setRefundSpeed('normal');
    setRefundDialogError(null);
    refundDialogRef.current?.showModal();
  };

  const openRefundForPayment = (pay: AdminPayment) => {
    openRefundModalWithPayments([pay]);
  };

  const openRefundForTeam = (teamCode: string) => {
    const teamPayments = payments.filter(
      (p) => p.teamCode === teamCode && getRefundSummaryForPayment(p).canRefund
    );
    if (teamPayments.length === 0) {
      setTeamActionMsg(
        `No refundable Razorpay payment found for team ${teamCode}.`
      );
      return;
    }
    openRefundModalWithPayments(teamPayments);
  };

  const handleSubmitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    const summary = getRefundSummaryForPayment(refundTarget);
    const amountInr =
      refundType === 'full' ? summary.remainingInr : Number(refundAmountInput);

    if (!Number.isFinite(amountInr) || amountInr < 1) {
      setRefundDialogError('Enter a valid refund amount of at least ₹1.');
      return;
    }
    if (Math.round(amountInr * 100) > summary.remainingPaise) {
      setRefundDialogError(
        `Amount cannot exceed ₹${summary.remainingInr.toFixed(2)}.`
      );
      return;
    }

    setRefundSubmitting(true);
    setRefundDialogError(null);
    setPaymentFeedback(null);
    setTeamActionMsg(null);
    try {
      const res = await fetch('/api/admin/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'refund',
          merchantOrderId: refundTarget.merchantOrderId,
          amountPaise: Math.round(amountInr * 100),
          reason: refundReason.trim() || undefined,
          speed: refundSpeed,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        refund?: { id?: string; status?: string };
        status?: string;
      };
      if (!res.ok || !json.ok) {
        setRefundDialogError(
          json.error || 'Razorpay rejected the refund request.'
        );
        return;
      }
      const msg = `Refund ${json.refund?.id || ''} initiated (${json.refund?.status || 'pending'}) for ${refundTarget.teamCode} — Order status: ${json.status || 'updated'}.`;
      setPaymentFeedback({ kind: 'ok', text: msg });
      setTeamActionMsg(msg);
      refundDialogRef.current?.close();
      await loadAllAdminData();
    } catch {
      setRefundDialogError('Network error submitting refund request.');
    } finally {
      setRefundSubmitting(false);
    }
  };

  const handleSyncRefundsForPayment = async (pay: AdminPayment) => {
    setSyncingOrderId(pay.merchantOrderId);
    setPaymentFeedback(null);
    try {
      const res = await fetch('/api/admin/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync',
          merchantOrderId: pay.merchantOrderId,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        syncedCount?: number;
        status?: string;
      };
      if (!res.ok || !json.ok) {
        setPaymentFeedback({
          kind: 'error',
          text: json.error || 'Unable to sync refunds from Razorpay.',
        });
      } else {
        setPaymentFeedback({
          kind: 'ok',
          text: `Synced ${pay.merchantOrderId}: ${json.syncedCount || 0} refund(s) found on Razorpay (status: ${json.status}).`,
        });
        await loadAllAdminData();
      }
    } catch {
      setPaymentFeedback({
        kind: 'error',
        text: 'Network error syncing refunds from Razorpay.',
      });
    } finally {
      setSyncingOrderId(null);
    }
  };

  const handleSyncAllRefunds = async () => {
    setSyncingAllRefunds(true);
    setPaymentFeedback(null);
    try {
      const res = await fetch('/api/admin/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync_all' }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        checkedPayments?: number;
        syncedRefunds?: number;
        errors?: string[];
      };
      if (!res.ok || !json.ok) {
        setPaymentFeedback({
          kind: 'error',
          text:
            json.error ||
            (json.errors?.[0]
              ? `Razorpay sync failed: ${json.errors[0]}`
              : 'Unable to sync refunds from Razorpay.'),
        });
      } else {
        setPaymentFeedback({
          kind: 'ok',
          text: `Checked ${json.checkedPayments || 0} Razorpay payment(s) and updated ${json.syncedRefunds || 0} refund record(s).`,
        });
        await loadAllAdminData();
      }
    } catch {
      setPaymentFeedback({
        kind: 'error',
        text: 'Network error syncing Razorpay refunds.',
      });
    } finally {
      setSyncingAllRefunds(false);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredTeams = teams.filter(
    (t) =>
      !q ||
      t.teamCode.toLowerCase().includes(q) ||
      t.teamName.toLowerCase().includes(q) ||
      t.leader.name.toLowerCase().includes(q) ||
      t.leader.email.toLowerCase().includes(q) ||
      t.trackTitle.toLowerCase().includes(q) ||
      (t.referralCode || '').toLowerCase().includes(q) ||
      (t.volunteerName || '').toLowerCase().includes(q) ||
      (t.razorpayPaymentId || '').toLowerCase().includes(q) ||
      (t.razorpayOrderId || '').toLowerCase().includes(q) ||
      (t.merchantOrderId || '').toLowerCase().includes(q) ||
      (t.refundStatus || '').toLowerCase().includes(q)
  );
  const filteredParticipants = participants.filter(
    (p) =>
      !q ||
      p.ticketId.toLowerCase().includes(q) ||
      p.fullName.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.teamCode.toLowerCase().includes(q) ||
      p.teamName.toLowerCase().includes(q) ||
      p.organization.toLowerCase().includes(q) ||
      (p.referralCode || '').toLowerCase().includes(q)
  );
  const filteredPayments = payments.filter((pay) => {
    const matchesQuery =
      !q ||
      pay.merchantOrderId.toLowerCase().includes(q) ||
      (pay.razorpayOrderId || '').toLowerCase().includes(q) ||
      (pay.razorpayPaymentId || '').toLowerCase().includes(q) ||
      (pay.refundId || '').toLowerCase().includes(q) ||
      pay.teamCode.toLowerCase().includes(q) ||
      pay.payerName.toLowerCase().includes(q) ||
      pay.payerEmail.toLowerCase().includes(q) ||
      pay.status.toLowerCase().includes(q) ||
      (pay.refundStatus || '').toLowerCase().includes(q);
    if (!matchesQuery) return false;
    if (paymentFilter === 'net') {
      return pay.status === 'COMPLETED' || pay.status === 'PARTIALLY_REFUNDED';
    }
    if (paymentFilter === 'refunded') {
      return (
        pay.status === 'REFUNDED' ||
        pay.status === 'PARTIALLY_REFUNDED' ||
        pay.refundStatus === 'processed'
      );
    }
    if (paymentFilter === 'pending_refund') {
      return getRefundSummaryForPayment(pay).pendingPaise > 0;
    }
    if (paymentFilter === 'pending') {
      return pay.status === 'INITIATED' || pay.status === 'PENDING';
    }
    if (paymentFilter === 'failed') {
      return pay.status === 'FAILED';
    }
    return true;
  });

  return (
    <main className="min-h-screen bg-surface-page pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-[#F97316]"
          >
            <ArrowLeft className="size-4" />
            <span>Back to {EVENT_CONFIG.name}</span>
          </Link>

          {authenticated && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={loadAllAdminData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-card border border-border-gold text-xs font-bold cursor-pointer hover:border-[#F97316]"
              >
                <RefreshCw className="size-3.5" />
                <span>Refresh</span>
              </button>
              <div className="inline-flex items-center rounded-xl border border-ink-primary/70 overflow-hidden bg-surface-card">
                <select
                  aria-label="Choose CSV dataset to export"
                  value={exportDataset}
                  onChange={(e) => setExportDataset(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-bold bg-surface-card text-ink-primary focus:outline-none cursor-pointer"
                >
                  <option value="participants">Participants CSV</option>
                  <option value="teams">Teams CSV</option>
                  <option value="payments">Payments CSV</option>
                  <option value="volunteers">Volunteers CSV</option>
                  <option value="sponsors">Sponsors CSV</option>
                  <option value="interest">Interest Leads CSV</option>
                </select>
                <a
                  href={`/api/admin/export?dataset=${encodeURIComponent(exportDataset)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#171717] text-[#FFF9F0] text-xs font-bold hover:bg-[#2a2723]"
                >
                  <Download className="size-3.5" />
                  <span>Export</span>
                </a>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-card border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 text-xs font-bold cursor-pointer"
              >
                <LogOut className="size-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {sessionLoading ? (
          <DashboardSkeleton label="Loading organizer console..." />
        ) : !authenticated ? (
          <div className="max-w-md mx-auto rounded-3xl border-2 border-border-gold bg-surface-card p-7 sm:p-10 shadow-xl">
            <div className="text-center mb-6">
              <AmdavadLogo
                className="h-12 w-auto object-contain mx-auto mb-3"
                width={180}
                height={58}
              />
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-tint text-ink-accent text-xs font-bold uppercase tracking-widest mb-2">
                <ShieldCheck className="size-3.5" />
                Organizer Console
              </span>
              <h1 className="font-sketch-block text-3xl text-ink-primary">
                {adminConfigured
                  ? 'Admin Sign In'
                  : setupAllowed
                    ? 'Setup Admin Passkey'
                    : 'Admin Key Required'}
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary mt-2">
                {adminConfigured
                  ? 'Enter your ADMIN_ACCESS_KEY or saved organizer passkey to manage teams, check-ins, Razorpay keys, and emails.'
                  : setupAllowed
                    ? 'First-time setup: create a secure organizer passkey (at least 8 characters) to protect this console and your Razorpay/SMTP keys.'
                    : 'Production security lock: set ADMIN_ACCESS_KEY in your environment variables before accessing the organizer console.'}
              </p>
            </div>

            {!adminConfigured && !setupAllowed ? (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/70 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <p className="font-bold">Setup locked in production mode</p>
                <p>
                  Add <code>ADMIN_ACCESS_KEY=your-strong-secret</code> to your
                  hosting environment variables (or <code>.env.local</code>) and
                  restart the server.
                </p>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-passkey"
                    className="block text-sm font-bold text-ink-primary mb-1.5"
                  >
                    {adminConfigured ? 'Admin Passkey' : 'New Admin Passkey'}
                  </label>
                  <input
                    id="admin-passkey"
                    type="password"
                    required
                    minLength={adminConfigured ? 1 : 8}
                    value={passkey}
                    onChange={(e) => setPasskey(e.target.value)}
                    placeholder="Enter passkey..."
                    className="w-full px-4 py-3 min-h-[48px] rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  />
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 text-red-700 dark:text-red-300 px-4 py-3 text-sm font-semibold"
                  >
                    {authError}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  disabled={authSubmitting}
                  className="w-full py-3.5 flex items-center justify-center gap-2 font-bold"
                >
                  <KeyRound className="size-4" />
                  <span>
                    {authSubmitting
                      ? 'Unlocking...'
                      : adminConfigured
                        ? 'Unlock Organizer Console'
                        : 'Create Passkey & Continue'}
                  </span>
                </Button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header + Tabs */}
            <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-7 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-sketch-block text-3xl text-ink-primary">
                    Organizer{' '}
                    <span className="text-[#F97316]">Command Center</span>
                  </h1>
                  {dataLoading && !settings ? (
                    <Skeleton className="h-4 w-72 max-w-full mt-1.5 rounded-full" />
                  ) : (
                    <>
                      <p className="text-xs sm:text-sm text-ink-secondary">
                        Payment Gateway:{' '}
                        <strong className="uppercase">
                          {settings?.paymentMode || 'razorpay'}
                        </strong>{' '}
                        ({settings?.razorpayEnv || 'test'}) • Email Transport:{' '}
                        <strong className="uppercase">
                          {settings?.resolvedEmailProvider || '—'}
                        </strong>
                      </p>
                      {settings?.razorpayEnv === 'test' && (
                        <p className="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/55 border border-amber-300 dark:border-amber-700/70 text-amber-900 dark:text-amber-200 text-xs font-bold">
                          Razorpay Test Mode Active — Switch to Live keys before
                          taking real public payments
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="size-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    aria-label="Search teams, participants, or tickets"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search team, name, ticket..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-border-subtle bg-surface-input text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4">
                {[
                  {
                    id: 'overview' as TabId,
                    label: 'Overview',
                    icon: <ShieldCheck className="size-4" />,
                  },
                  {
                    id: 'teams' as TabId,
                    label: `Teams (${teams.length})`,
                    icon: <Users className="size-4" />,
                  },
                  {
                    id: 'participants' as TabId,
                    label: `Participants (${participants.length})`,
                    icon: <QrCode className="size-4" />,
                  },
                  {
                    id: 'volunteers' as TabId,
                    label: `Volunteers (${volunteers.length})`,
                    icon: <Share2 className="size-4" />,
                  },
                  {
                    id: 'leads' as TabId,
                    label: `Leads (${sponsorEnquiries.length + interestLeads.length})`,
                    icon: <MessageSquareHeart className="size-4" />,
                  },
                  {
                    id: 'compose' as TabId,
                    label: 'Compose Email',
                    icon: <Send className="size-4" />,
                  },
                  {
                    id: 'payments' as TabId,
                    label: `Razorpay & Emails`,
                    icon: <Wallet className="size-4" />,
                  },
                  {
                    id: 'keys' as TabId,
                    label: 'Event Settings',
                    icon: <Settings className="size-4" />,
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                      tab === item.id
                        ? 'bg-[#F97316] text-white border-ink-primary/70 shadow-[0_3px_0_0_#171717]'
                        : 'bg-surface-page text-ink-secondary border-border-subtle hover:border-[#D4A853]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {dataLoading && !stats ? (
              <DashboardSkeleton label="Loading admin dashboard data..." />
            ) : (
              <>
                {/* Tab 1: Overview */}
                {tab === 'overview' && stats && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        {
                          label: 'Confirmed Teams',
                          value: stats.totalTeams,
                          sub: `${stats.soloTeams} solo • ${stats.referredTeamsCount || 0} referred`,
                        },
                        {
                          label: 'Total Hackers',
                          value: stats.totalParticipants,
                          sub: `${stats.checkedInCount} checked in`,
                        },
                        {
                          label: 'Net Razorpay Revenue',
                          value: `₹${stats.totalRevenueInr}`,
                          sub: `₹${stats.grossRevenueInr ?? stats.totalRevenueInr} gross • ${stats.completedPaymentsCount} paid`,
                        },
                        {
                          label: 'Total Refunded',
                          value: `₹${stats.refundedAmountInr ?? 0}`,
                          sub: `${(stats.refundedPaymentsCount ?? 0) + (stats.partiallyRefundedPaymentsCount ?? 0)} refunded • ${stats.pendingRefundsCount ?? 0} pending`,
                        },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5 shadow-sm"
                        >
                          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                            {kpi.label}
                          </p>
                          <p className="text-3xl font-extrabold text-ink-primary mt-1 tabular-nums">
                            {kpi.value}
                          </p>
                          <p className="text-xs text-ink-accent font-semibold mt-1">
                            {kpi.sub}
                          </p>
                        </div>
                      ))}
                    </div>

                    <RevenuePieChart
                      netReceivedInr={stats.totalRevenueInr}
                      grossRevenueInr={
                        stats.grossRevenueInr ?? stats.totalRevenueInr
                      }
                      slices={[
                        {
                          id: 'net',
                          label: 'Net Received',
                          amountInr: stats.totalRevenueInr,
                          count: stats.completedPaymentsCount,
                          color: '#16A34A',
                          description:
                            'Captured funds retained after processed refunds.',
                        },
                        {
                          id: 'refunded',
                          label: 'Refunded',
                          amountInr: stats.refundedAmountInr ?? 0,
                          count:
                            (stats.refundedPaymentsCount ?? 0) +
                            (stats.partiallyRefundedPaymentsCount ?? 0),
                          color: '#DC2626',
                          description:
                            'Processed full and partial Razorpay refunds.',
                        },
                        {
                          id: 'pending_refund',
                          label: 'Pending Refund',
                          amountInr: stats.pendingRefundAmountInr ?? 0,
                          count: stats.pendingRefundsCount ?? 0,
                          color: '#F59E0B',
                          description:
                            'Refunds initiated and awaiting bank settlement.',
                        },
                        {
                          id: 'pending',
                          label: 'Awaiting Payment',
                          amountInr: stats.pendingPaymentsAmountInr ?? 0,
                          count: stats.pendingPaymentsCount,
                          color: '#3B82F6',
                          description: 'Initiated orders not yet completed.',
                        },
                        {
                          id: 'failed',
                          label: 'Failed Attempts',
                          amountInr: stats.failedPaymentsAmountInr ?? 0,
                          count: stats.failedPaymentsCount ?? 0,
                          color: '#64748B',
                          description: 'Abandoned or failed checkout attempts.',
                        },
                      ]}
                      onSelectSlice={(sliceId) => {
                        if (
                          sliceId === 'net' ||
                          sliceId === 'refunded' ||
                          sliceId === 'pending_refund' ||
                          sliceId === 'pending' ||
                          sliceId === 'failed'
                        ) {
                          setPaymentFilter(sliceId);
                          setTab('payments');
                        }
                      }}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5">
                        <h2 className="font-bold text-sm uppercase tracking-wider text-ink-accent mb-3">
                          Tracks Breakdown
                        </h2>
                        <ul className="space-y-2 text-sm">
                          {Object.entries(stats.trackCounts).map(
                            ([track, count]) => (
                              <li key={track} className="flex justify-between">
                                <span className="text-ink-secondary">
                                  {track}
                                </span>
                                <span className="font-bold text-ink-primary">
                                  {count}
                                </span>
                              </li>
                            )
                          )}
                          {Object.keys(stats.trackCounts).length === 0 && (
                            <li className="text-xs text-ink-muted">
                              No teams registered yet.
                            </li>
                          )}
                        </ul>
                      </div>

                      <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5">
                        <h2 className="font-bold text-sm uppercase tracking-wider text-ink-accent mb-3">
                          T-Shirt Inventory
                        </h2>
                        <ul className="space-y-2 text-sm">
                          {Object.entries(stats.tshirtCounts).map(
                            ([sz, count]) => (
                              <li key={sz} className="flex justify-between">
                                <span className="text-ink-secondary">
                                  Size {sz}
                                </span>
                                <span className="font-bold text-ink-primary">
                                  {count}
                                </span>
                              </li>
                            )
                          )}
                          {Object.keys(stats.tshirtCounts).length === 0 && (
                            <li className="text-xs text-ink-muted">
                              No tickets issued yet.
                            </li>
                          )}
                        </ul>
                      </div>

                      <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-5">
                        <h2 className="font-bold text-sm uppercase tracking-wider text-ink-accent mb-3">
                          Dietary Counts
                        </h2>
                        <ul className="space-y-2 text-sm">
                          {Object.entries(stats.dietaryCounts).map(
                            ([diet, count]) => (
                              <li key={diet} className="flex justify-between">
                                <span className="text-ink-secondary uppercase">
                                  {diet}
                                </span>
                                <span className="font-bold text-ink-primary">
                                  {count}
                                </span>
                              </li>
                            )
                          )}
                          {Object.keys(stats.dietaryCounts).length === 0 && (
                            <li className="text-xs text-ink-muted">
                              No participants yet.
                            </li>
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Teams */}
                {tab === 'teams' && (
                  <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6 space-y-4">
                    {teamActionMsg && (
                      <div
                        role="status"
                        className="rounded-xl border border-border-gold bg-surface-page px-4 py-2.5 text-xs sm:text-sm font-semibold text-ink-primary"
                      >
                        {teamActionMsg}
                      </div>
                    )}
                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="teams-table-caption"
                      className="ah-table-wrapper"
                    >
                      <table className="text-left text-xs sm:text-sm">
                        <caption
                          id="teams-table-caption"
                          className="text-left font-bold text-lg text-ink-primary mb-3"
                        >
                          Registered Teams &amp; Leaders
                        </caption>
                        <thead className="bg-surface-page border-b-2 border-border-subtle">
                          <tr>
                            <th scope="col" className="p-3 font-bold">
                              Team
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Leader Contact
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Organization
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Track
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Seats
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Paid
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Controls
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8D5B5]">
                          {filteredTeams.map((t) => (
                            <tr
                              key={t.teamCode}
                              className="hover:bg-surface-elevated"
                            >
                              <th
                                scope="row"
                                className="p-3 font-bold text-ink-primary"
                              >
                                <div>{t.teamName}</div>
                                <div className="font-mono text-xs text-ink-accent">
                                  {t.teamCode} ({t.participationType})
                                </div>
                                {t.referralCode && (
                                  <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-tint border border-border-gold font-mono text-[10px] text-ink-accent">
                                    Ref: {t.referralCode}
                                    {t.volunteerName
                                      ? ` (${t.volunteerName})`
                                      : ''}
                                  </div>
                                )}
                              </th>
                              <td className="p-3">
                                <div className="font-semibold">
                                  {t.leader.name}
                                </div>
                                <div className="text-xs text-ink-secondary">
                                  {t.leader.email}
                                </div>
                                <div className="text-xs text-ink-secondary">
                                  {t.leader.phone} (WA:{' '}
                                  {t.leader.whatsappNumber})
                                </div>
                              </td>
                              <td className="p-3 text-xs">
                                <div>{t.leader.organization}</div>
                                <div className="text-ink-muted">
                                  {t.leader.city}, {t.leader.state}
                                </div>
                              </td>
                              <td className="p-3">{t.trackTitle}</td>
                              <td className="p-3 font-semibold">
                                {t.claimedSeats}/{t.maxTeamSize} ({t.paidSeats}{' '}
                                paid)
                              </td>
                              <td className="p-3 font-bold text-[#16A34A]">
                                <div>₹{t.totalPaidAmountInr}</div>
                                {(t.totalDiscountInr ?? 0) > 0 && (
                                  <div className="text-[11px] font-medium text-ink-accent">
                                    -₹{t.totalDiscountInr} off
                                  </div>
                                )}
                                {(t.refundedAmountInr ?? 0) > 0 && (
                                  <div className="text-[11px] font-bold text-red-600 dark:text-red-400">
                                    -₹{t.refundedAmountInr} refunded
                                  </div>
                                )}
                                {t.refundStatus &&
                                  t.refundStatus !== 'none' && (
                                    <span
                                      className={`mt-0.5 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        t.refundStatus === 'refunded'
                                          ? 'bg-red-100 dark:bg-red-900/55 text-red-700 dark:text-red-300'
                                          : 'bg-amber-100 dark:bg-amber-900/55 text-amber-800 dark:text-amber-200'
                                      }`}
                                    >
                                      {t.refundStatus.replace('_', ' ')}
                                    </span>
                                  )}
                              </td>
                              <td className="p-3 whitespace-nowrap space-x-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditTeam(t)}
                                  className="px-2.5 py-1 rounded-lg border border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316]"
                                >
                                  Manage
                                </button>
                                {payments.some(
                                  (p) =>
                                    p.teamCode === t.teamCode &&
                                    getRefundSummaryForPayment(p).canRefund
                                ) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openRefundForTeam(t.teamCode)
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 text-xs font-bold text-red-700 dark:text-red-300 cursor-pointer hover:bg-red-100"
                                  >
                                    <RotateCcw className="size-3" />
                                    <span>Refund</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Tab 3: Participants & Check-in */}
                {tab === 'participants' && (
                  <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6">
                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="participants-table-caption"
                      className="ah-table-wrapper"
                    >
                      <table className="text-left text-xs sm:text-sm">
                        <caption
                          id="participants-table-caption"
                          className="text-left font-bold text-lg text-ink-primary mb-3"
                        >
                          All Confirmed Tickets &amp; Onsite Check-In
                        </caption>
                        <thead className="bg-surface-page border-b-2 border-border-subtle">
                          <tr>
                            <th scope="col" className="p-3 font-bold">
                              Ticket ID
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Participant
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Team
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Logistics
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Email
                            </th>
                            <th scope="col" className="p-3 font-bold">
                              Check-In
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8D5B5]">
                          {filteredParticipants.map((p) => (
                            <tr
                              key={p.ticketId}
                              className="hover:bg-surface-elevated"
                            >
                              <th scope="row" className="p-3 font-mono text-xs">
                                <Link
                                  href={`/ticket/${encodeURIComponent(p.ticketId)}`}
                                  className="text-ink-accent font-bold hover:underline"
                                >
                                  {p.ticketId}
                                </Link>
                              </th>
                              <td className="p-3">
                                <div className="font-bold text-ink-primary">
                                  {p.fullName}{' '}
                                  <span className="text-[11px] text-ink-muted uppercase">
                                    ({p.role})
                                  </span>
                                </div>
                                <div className="text-xs text-ink-secondary">
                                  {p.email}
                                </div>
                                <div className="text-xs text-ink-secondary">
                                  {p.phone} • {p.organization}
                                </div>
                              </td>
                              <td className="p-3">
                                <div className="font-semibold">
                                  {p.teamName}
                                </div>
                                <div className="font-mono text-xs text-ink-muted">
                                  {p.teamCode}
                                </div>
                                {p.referralCode && (
                                  <div className="mt-0.5 font-mono text-[10px] font-bold text-ink-accent">
                                    Ref: {p.referralCode}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 text-xs">
                                Tee: <strong>{p.tshirtSize}</strong> •{' '}
                                {p.dietaryPreference.toUpperCase()}
                              </td>
                              <td className="p-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleResendParticipantEmail(p.ticketId)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-gold text-xs font-bold cursor-pointer hover:border-[#F97316]"
                                >
                                  <Mail className="size-3" />
                                  <span>
                                    {p.confirmationEmailSent
                                      ? 'Resend'
                                      : 'Send'}
                                  </span>
                                </button>
                              </td>
                              <td className="p-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleCheckin(
                                      p.ticketId,
                                      !p.checkedIn
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                    p.checkedIn
                                      ? 'bg-[#16A34A] text-white'
                                      : 'bg-surface-page border border-ink-primary/70 text-ink-primary'
                                  }`}
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  <span>
                                    {p.checkedIn ? 'Checked In' : 'Check In'}
                                  </span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Tab 3.5: Volunteers & Affiliate Leaderboard */}
                {tab === 'volunteers' && (
                  <div className="space-y-6">
                    {volMessage && (
                      <div className="rounded-2xl border-2 border-border-gold bg-surface-card px-5 py-3.5 text-sm font-semibold text-ink-primary">
                        {volMessage}
                      </div>
                    )}

                    {/* Volunteer Summary Row */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                        <p className="text-xs font-bold uppercase text-ink-muted">
                          Total Volunteers
                        </p>
                        <p className="text-2xl font-extrabold text-ink-primary mt-1">
                          {volunteers.length}
                        </p>
                      </div>
                      <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                        <p className="text-xs font-bold uppercase text-ink-muted">
                          Total Link Clicks
                        </p>
                        <p className="text-2xl font-extrabold text-ink-primary mt-1">
                          {volunteers.reduce((acc, v) => acc + v.linkClicks, 0)}
                        </p>
                      </div>
                      <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                        <p className="text-xs font-bold uppercase text-ink-muted">
                          Referred Teams
                        </p>
                        <p className="text-2xl font-extrabold text-ink-accent mt-1">
                          {volunteers.reduce(
                            (acc, v) => acc + v.referredTeamsCount,
                            0
                          )}
                        </p>
                      </div>
                      <div className="rounded-2xl border-2 border-border-subtle bg-surface-card p-4">
                        <p className="text-xs font-bold uppercase text-ink-muted">
                          Referred Hackers
                        </p>
                        <p className="text-2xl font-extrabold text-[#16A34A] mt-1">
                          {volunteers.reduce(
                            (acc, v) => acc + v.referredParticipantsCount,
                            0
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Create Volunteer Form */}
                    <form
                      onSubmit={handleCreateVolunteer}
                      className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-bold text-lg text-ink-primary flex items-center gap-2">
                            <UserPlus className="size-5 text-[#F97316]" />
                            <span>
                              Create Volunteer Coupon Code &amp; Affiliate Link
                            </span>
                          </h2>
                          <p className="text-xs text-ink-secondary mt-0.5">
                            Organizers can create coupon codes with optional
                            per-ticket discounts (enforced server-side above
                            ₹1/ticket for Razorpay). Volunteers sign in at{' '}
                            <code className="font-mono">/volunteer</code>.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor="adm-vol-name"
                            className="block text-xs font-bold mb-1"
                          >
                            Volunteer Name *
                          </label>
                          <input
                            id="adm-vol-name"
                            type="text"
                            required
                            minLength={2}
                            value={volName}
                            onChange={(e) => setVolName(e.target.value)}
                            placeholder="Aarav Mehta"
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-email"
                            className="block text-xs font-bold mb-1"
                          >
                            Email *
                          </label>
                          <input
                            id="adm-vol-email"
                            type="email"
                            required
                            value={volEmail}
                            onChange={(e) => setVolEmail(e.target.value)}
                            placeholder="aarav@college.edu"
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-phone"
                            className="block text-xs font-bold mb-1"
                          >
                            Phone / WhatsApp *
                          </label>
                          <input
                            id="adm-vol-phone"
                            type="tel"
                            required
                            value={volPhone}
                            onChange={(e) => setVolPhone(e.target.value)}
                            placeholder="+91 9876543210"
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-org"
                            className="block text-xs font-bold mb-1"
                          >
                            College / Chapter
                          </label>
                          <input
                            id="adm-vol-org"
                            type="text"
                            value={volOrg}
                            onChange={(e) => setVolOrg(e.target.value)}
                            placeholder="Nirma University"
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-role"
                            className="block text-xs font-bold mb-1"
                          >
                            Role Title
                          </label>
                          <input
                            id="adm-vol-role"
                            type="text"
                            value={volRole}
                            onChange={(e) => setVolRole(e.target.value)}
                            placeholder="Campus Ambassador"
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-code"
                            className="block text-xs font-bold mb-1"
                          >
                            Coupon / Link Code *
                          </label>
                          <input
                            id="adm-vol-code"
                            type="text"
                            required
                            minLength={3}
                            maxLength={20}
                            pattern="[A-Za-z0-9_-]{3,20}"
                            value={volCode}
                            onChange={(e) =>
                              setVolCode(e.target.value.toUpperCase())
                            }
                            placeholder="NIRMA20"
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle font-mono text-sm uppercase"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-pin"
                            className="block text-xs font-bold mb-1"
                          >
                            Volunteer Passcode (min 6 chars) *
                          </label>
                          <input
                            id="adm-vol-pin"
                            type="text"
                            required
                            minLength={6}
                            value={volPin}
                            onChange={(e) => setVolPin(e.target.value)}
                            placeholder="Create dashboard PIN"
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle font-mono text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-dtype"
                            className="block text-xs font-bold mb-1"
                          >
                            Coupon Discount Mode
                          </label>
                          <select
                            id="adm-vol-dtype"
                            value={volDiscountType}
                            onChange={(e) =>
                              setVolDiscountType(
                                e.target.value as VolunteerDiscountType
                              )
                            }
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
                          >
                            <option value="none">Tracking Only (₹0 off)</option>
                            <option value="flat_per_seat">
                              Flat ₹ Off Per Ticket
                            </option>
                            <option value="percent">Percentage % Off</option>
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="adm-vol-dval"
                            className="block text-xs font-bold mb-1"
                          >
                            Discount Value (
                            {volDiscountType === 'percent' ? '%' : '₹'})
                          </label>
                          <input
                            id="adm-vol-dval"
                            type="number"
                            min={0}
                            max={volDiscountType === 'percent' ? 99 : 500}
                            disabled={volDiscountType === 'none'}
                            value={
                              volDiscountType === 'none'
                                ? '0'
                                : volDiscountValue
                            }
                            onChange={(e) =>
                              setVolDiscountValue(e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm disabled:bg-surface-subtle"
                          />
                        </div>
                      </div>

                      <div className="pt-1">
                        <Button
                          type="submit"
                          variant="primary"
                          disabled={volSubmitting}
                          className="px-6 py-2.5 text-sm font-bold inline-flex items-center gap-2"
                        >
                          <Gift className="size-4" />
                          <span>
                            {volSubmitting
                              ? 'Creating...'
                              : 'Create Volunteer Code'}
                          </span>
                        </Button>
                      </div>
                    </form>

                    {/* Volunteers Leaderboard Table */}
                    <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6">
                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby="volunteers-leaderboard-caption"
                        className="ah-table-wrapper"
                      >
                        <table className="text-left text-xs sm:text-sm">
                          <caption
                            id="volunteers-leaderboard-caption"
                            className="text-left font-bold text-lg text-ink-primary mb-3"
                          >
                            Volunteer Leaderboard &amp; Affiliate Attribution
                          </caption>
                          <thead className="bg-surface-page border-b-2 border-border-subtle">
                            <tr>
                              <th scope="col" className="p-3 font-bold">
                                Volunteer
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Code &amp; Link
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Discount
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Clicks
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Referred
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Revenue
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Controls
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8D5B5]">
                            {volunteers
                              .filter(
                                (v) =>
                                  !q ||
                                  v.code.toLowerCase().includes(q) ||
                                  v.name.toLowerCase().includes(q) ||
                                  v.email.toLowerCase().includes(q) ||
                                  v.organization.toLowerCase().includes(q)
                              )
                              .map((v) => (
                                <tr
                                  key={v.code}
                                  className="hover:bg-surface-elevated"
                                >
                                  <th scope="row" className="p-3">
                                    <div className="font-bold text-ink-primary">
                                      {v.name}
                                    </div>
                                    <div className="text-xs text-ink-secondary">
                                      {v.roleTitle} • {v.organization}
                                      {v.city ? ` (${v.city})` : ''}
                                    </div>
                                    <div className="text-[11px] text-ink-muted">
                                      {v.email} • {v.phone}
                                      {v.availability
                                        ? ` • ${v.availability.replace('_', ' ')}`
                                        : ''}
                                    </div>
                                    {v.motivation && (
                                      <div className="text-[11px] italic text-ink-accent mt-0.5 max-w-xs truncate">
                                        “{v.motivation}”
                                      </div>
                                    )}
                                  </th>
                                  <td className="p-3">
                                    <div className="font-mono font-bold text-ink-accent">
                                      {v.code}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleCopyVolunteerLink(v.code)
                                      }
                                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-ink-primary hover:text-[#F97316] cursor-pointer"
                                    >
                                      {copiedVolCode === v.code ? (
                                        <Check className="size-3 text-[#16A34A]" />
                                      ) : (
                                        <Link2 className="size-3" />
                                      )}
                                      <span>
                                        {copiedVolCode === v.code
                                          ? 'Copied /r/' + v.code
                                          : 'Copy /r/' + v.code}
                                      </span>
                                    </button>
                                  </td>
                                  <td className="p-3 text-xs font-semibold text-ink-accent">
                                    {v.discountLabel}
                                  </td>
                                  <td className="p-3 font-bold">
                                    {v.linkClicks}
                                  </td>
                                  <td className="p-3">
                                    <div className="font-bold text-ink-primary">
                                      {v.referredTeamsCount} teams
                                    </div>
                                    <div className="text-xs text-ink-secondary">
                                      {v.referredParticipantsCount} hackers
                                    </div>
                                  </td>
                                  <td className="p-3">
                                    <div className="font-bold text-[#16A34A]">
                                      ₹{v.referredRevenueInr}
                                    </div>
                                    {v.totalDiscountGivenInr > 0 && (
                                      <div className="text-[11px] text-ink-accent">
                                        -₹{v.totalDiscountGivenInr} saved
                                      </div>
                                    )}
                                  </td>
                                  <td className="p-3 space-x-1.5 whitespace-nowrap">
                                    {v.approvalStatus === 'pending' ? (
                                      <>
                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-900/55 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700/70">
                                          Pending
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleReviewVolunteer(
                                              v,
                                              'approved'
                                            )
                                          }
                                          className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer bg-[#16A34A] text-white border border-[#14532D] hover:bg-[#15803d]"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleReviewVolunteer(
                                              v,
                                              'rejected'
                                            )
                                          }
                                          className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#fecaca]"
                                        >
                                          Reject
                                        </button>
                                      </>
                                    ) : v.approvalStatus === 'rejected' ? (
                                      <>
                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 dark:bg-red-900/55 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-700/70">
                                          Rejected
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleReviewVolunteer(
                                              v,
                                              'approved'
                                            )
                                          }
                                          className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]"
                                        >
                                          Approve
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleToggleVolunteerActive(v)
                                        }
                                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                          v.active
                                            ? 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]'
                                            : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]'
                                        }`}
                                      >
                                        {v.active ? 'Active' : 'Paused'}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => openEditVolunteer(v)}
                                      className="px-2.5 py-1 rounded-lg border border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316]"
                                    >
                                      Edit
                                    </button>
                                    {v.referredTeamsCount === 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleDeleteVolunteer(v)
                                        }
                                        aria-label={`Delete volunteer ${v.code}`}
                                        className="inline-flex items-center px-2 py-1 rounded-lg border border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 text-xs font-bold text-red-700 dark:text-red-300 cursor-pointer hover:bg-red-100"
                                      >
                                        <Trash2 className="size-3.5" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            {volunteers.length === 0 && (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="p-6 text-center text-xs text-ink-muted"
                                >
                                  No volunteer codes created yet. Use the form
                                  above or share{' '}
                                  <code className="font-mono">/volunteer</code>.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 3.6: Sponsor Enquiries & Early-Bird Leads */}
                {tab === 'leads' && (
                  <div className="space-y-6">
                    {leadsMessage && (
                      <div
                        role="status"
                        className="rounded-2xl border-2 border-border-gold bg-surface-card px-5 py-3 text-sm font-semibold text-ink-primary"
                      >
                        {leadsMessage}
                      </div>
                    )}

                    {/* Sponsor Enquiries */}
                    <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h2 className="font-bold text-lg text-ink-primary">
                          Sponsor &amp; Partner Enquiries (
                          {sponsorEnquiries.length})
                        </h2>
                        <a
                          href="/api/admin/export?dataset=sponsors"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#171717] text-[#FFF9F0] text-xs font-bold"
                        >
                          <Download className="size-3.5" />
                          <span>Export Sponsors CSV</span>
                        </a>
                      </div>
                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby="sponsor-leads-caption"
                        className="ah-table-wrapper"
                      >
                        <table className="text-left text-xs sm:text-sm">
                          <caption
                            id="sponsor-leads-caption"
                            className="sr-only"
                          >
                            Sponsorship and partnership enquiries
                          </caption>
                          <thead className="bg-surface-page border-b-2 border-border-subtle">
                            <tr>
                              <th scope="col" className="p-3 font-bold">
                                Contact
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Tier &amp; Details
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Status &amp; Notes
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Remove
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8D5B5]">
                            {sponsorEnquiries
                              .filter(
                                (s) =>
                                  !q ||
                                  s.organization.toLowerCase().includes(q) ||
                                  s.contactName.toLowerCase().includes(q) ||
                                  s.email.toLowerCase().includes(q) ||
                                  s.tier.toLowerCase().includes(q)
                              )
                              .map((s) => (
                                <tr
                                  key={s.id}
                                  className="hover:bg-surface-elevated"
                                >
                                  <th scope="row" className="p-3">
                                    <div className="font-bold text-ink-primary">
                                      {s.organization}
                                    </div>
                                    <div className="text-xs text-ink-secondary">
                                      {s.contactName}
                                    </div>
                                    <div className="text-[11px] text-ink-muted">
                                      {s.email} • {s.phone}
                                    </div>
                                  </th>
                                  <td className="p-3">
                                    <span className="inline-block px-2 py-0.5 rounded-full bg-surface-tint text-ink-accent text-[11px] font-bold mb-1">
                                      {s.tier}
                                    </span>
                                    <div className="text-xs text-ink-secondary max-w-xs">
                                      {s.howToHelp}
                                    </div>
                                  </td>
                                  <td className="p-3 space-y-1.5">
                                    <select
                                      aria-label={`Status for ${s.organization}`}
                                      value={s.status}
                                      onChange={(e) =>
                                        void handleUpdateLead('sponsor', s.id, {
                                          status: e.target.value as LeadStatus,
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg border border-border-gold bg-surface-card text-xs font-bold"
                                    >
                                      <option value="new">New</option>
                                      <option value="contacted">
                                        Contacted
                                      </option>
                                      <option value="confirmed">
                                        Confirmed
                                      </option>
                                      <option value="archived">Archived</option>
                                    </select>
                                    {s.adminNotes && (
                                      <div className="text-[11px] text-ink-secondary">
                                        Note: {s.adminNotes}
                                      </div>
                                    )}
                                  </td>
                                  <td className="p-3">
                                    <button
                                      type="button"
                                      aria-label={`Delete sponsor lead ${s.organization}`}
                                      onClick={() =>
                                        void handleDeleteLead('sponsor', s.id)
                                      }
                                      className="p-1.5 rounded-lg border border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 text-red-700 dark:text-red-300 cursor-pointer hover:bg-red-100"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            {sponsorEnquiries.length === 0 && (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="p-6 text-center text-xs text-ink-muted"
                                >
                                  No sponsorship enquiries submitted yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Early Bird Interest Leads */}
                    <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h2 className="font-bold text-lg text-ink-primary">
                          Early-Bird Interest Leads ({interestLeads.length})
                        </h2>
                        <a
                          href="/api/admin/export?dataset=interest"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#171717] text-[#FFF9F0] text-xs font-bold"
                        >
                          <Download className="size-3.5" />
                          <span>Export Interest CSV</span>
                        </a>
                      </div>
                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby="interest-leads-caption"
                        className="ah-table-wrapper"
                      >
                        <table className="text-left text-xs sm:text-sm">
                          <caption
                            id="interest-leads-caption"
                            className="sr-only"
                          >
                            Early-bird hacker interest leads
                          </caption>
                          <thead className="bg-surface-page border-b-2 border-border-subtle">
                            <tr>
                              <th scope="col" className="p-3 font-bold">
                                Person
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Category &amp; Organization
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Status
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Remove
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8D5B5]">
                            {interestLeads
                              .filter(
                                (l) =>
                                  !q ||
                                  l.name.toLowerCase().includes(q) ||
                                  l.email.toLowerCase().includes(q) ||
                                  l.organization.toLowerCase().includes(q)
                              )
                              .map((l) => (
                                <tr
                                  key={l.id}
                                  className="hover:bg-surface-elevated"
                                >
                                  <th scope="row" className="p-3">
                                    <div className="font-bold text-ink-primary">
                                      {l.name}
                                    </div>
                                    <div className="text-xs text-ink-secondary">
                                      {l.email}
                                    </div>
                                  </th>
                                  <td className="p-3 text-xs">
                                    <span className="uppercase font-bold text-ink-accent">
                                      {l.profileType}
                                    </span>{' '}
                                    • {l.organization}
                                    {l.professionRole
                                      ? ` (${l.professionRole})`
                                      : ''}
                                  </td>
                                  <td className="p-3">
                                    <select
                                      aria-label={`Status for ${l.name}`}
                                      value={l.status}
                                      onChange={(e) =>
                                        void handleUpdateLead(
                                          'interest',
                                          l.id,
                                          {
                                            status: e.target
                                              .value as LeadStatus,
                                          }
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-lg border border-border-gold bg-surface-card text-xs font-bold"
                                    >
                                      <option value="new">New</option>
                                      <option value="contacted">
                                        Contacted
                                      </option>
                                      <option value="confirmed">
                                        Confirmed
                                      </option>
                                      <option value="archived">Archived</option>
                                    </select>
                                  </td>
                                  <td className="p-3">
                                    <button
                                      type="button"
                                      aria-label={`Delete interest lead ${l.name}`}
                                      onClick={() =>
                                        void handleDeleteLead('interest', l.id)
                                      }
                                      className="p-1.5 rounded-lg border border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 text-red-700 dark:text-red-300 cursor-pointer hover:bg-red-100"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            {interestLeads.length === 0 && (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="p-6 text-center text-xs text-ink-muted"
                                >
                                  No early-bird leads submitted yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab: Compose Email via Resend */}
                {tab === 'compose' && (
                  <form
                    action="/api/admin/emails/send"
                    method="POST"
                    noValidate
                    aria-labelledby="compose-email-heading"
                    onSubmit={handleSendCustomEmail}
                    className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-7 space-y-5 max-w-3xl"
                  >
                    <div>
                      <h2
                        id="compose-email-heading"
                        className="font-bold text-xl text-ink-primary flex items-center gap-2"
                      >
                        <Mail className="size-5 text-[#F97316]" />
                        <span>Compose &amp; Send Email</span>
                      </h2>
                      <p className="text-xs sm:text-sm text-ink-secondary mt-1">
                        Send directly from your verified{' '}
                        <strong>@amdavadhacks.com</strong> addresses through
                        Resend (active transport:{' '}
                        <strong>
                          {settings?.resolvedEmailProvider || 'auto'}
                        </strong>
                        ). No Gmail or Outlook setup required.
                      </p>
                    </div>

                    {composeStatus && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`rounded-2xl border-2 px-4 py-3 text-sm font-semibold flex items-start gap-2 ${
                          composeStatus.kind === 'ok'
                            ? 'bg-green-50 dark:bg-green-950/50 border-green-600 text-green-900 dark:text-green-200'
                            : 'bg-red-50 dark:bg-red-950/55 border-red-600 text-red-900 dark:text-red-200'
                        }`}
                      >
                        {composeStatus.kind === 'ok' ? (
                          <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                        ) : (
                          <span aria-hidden="true">✕</span>
                        )}
                        <span>{composeStatus.text}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="compose-from"
                          className="text-xs sm:text-sm font-bold text-ink-primary"
                        >
                          From Address <span aria-hidden="true">*</span>
                        </label>
                        <select
                          id="compose-from"
                          name="fromEmail"
                          required
                          value={composeFrom}
                          onChange={(e) =>
                            handleComposeFromChange(e.target.value)
                          }
                          className="min-h-12 w-full rounded-xl border-2 border-border-subtle bg-surface-page px-3 py-2 text-base text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
                        >
                          {ADMIN_EMAIL_SENDERS.map((sender) => (
                            <option key={sender.email} value={sender.email}>
                              {sender.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="compose-from-name"
                          className="text-xs sm:text-sm font-bold text-ink-primary"
                        >
                          Sender Display Name
                        </label>
                        <input
                          id="compose-from-name"
                          name="fromName"
                          type="text"
                          maxLength={80}
                          value={composeFromName}
                          onChange={(e) => setComposeFromName(e.target.value)}
                          placeholder="Meet Ratwani — Amdavad Hacks"
                          className="min-h-12 w-full rounded-xl border-2 border-border-subtle bg-surface-page px-3 py-2 text-base text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="compose-reply-to"
                        className="text-xs sm:text-sm font-bold text-ink-primary"
                      >
                        Reply-To (Optional)
                      </label>
                      <span
                        id="compose-reply-to-hint"
                        className="text-xs text-ink-secondary"
                      >
                        Leave blank to receive replies at {composeFrom}.
                      </span>
                      <input
                        id="compose-reply-to"
                        name="replyTo"
                        type="email"
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-describedby="compose-reply-to-hint"
                        value={composeReplyTo}
                        onChange={(e) => setComposeReplyTo(e.target.value)}
                        placeholder={composeFrom}
                        className="min-h-12 w-full rounded-xl border-2 border-border-subtle bg-surface-page px-3 py-2 text-base text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="compose-to"
                        className="text-xs sm:text-sm font-bold text-ink-primary"
                      >
                        To (Recipients) <span aria-hidden="true">*</span>
                      </label>
                      <span
                        id="compose-to-hint"
                        className="text-xs text-ink-secondary"
                      >
                        Separate multiple emails with commas (max 50). Multiple
                        recipients are sent privately via BCC.
                      </span>
                      <div className="flex flex-wrap gap-2 py-1">
                        <button
                          type="button"
                          onClick={handleFillParticipants}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316]"
                        >
                          <Users className="size-3.5" />
                          <span>All Participants ({participants.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleFillTeamLeaders}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316]"
                        >
                          <ShieldCheck className="size-3.5" />
                          <span>Team Leaders ({teams.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleFillPortalUsers}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316]"
                        >
                          <Users className="size-3.5" />
                          <span>Signed-Up Users ({portalUsers.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleFillUnpaidSignups}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316]"
                        >
                          <Mail className="size-3.5" />
                          <span>Unpaid Signups</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleFillInterestLeads}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316]"
                        >
                          <MessageSquareHeart className="size-3.5" />
                          <span>Early-Bird Leads ({interestLeads.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setComposeTo('');
                            setComposeToError(null);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-border-subtle text-xs font-semibold text-ink-secondary cursor-pointer hover:border-ink-primary"
                        >
                          Clear
                        </button>
                      </div>
                      <input
                        ref={composeToRef}
                        id="compose-to"
                        name="to"
                        type="text"
                        required
                        inputMode="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        aria-invalid={composeToError ? 'true' : 'false'}
                        aria-describedby={
                          composeToError
                            ? 'compose-to-hint compose-to-error'
                            : 'compose-to-hint'
                        }
                        value={composeTo}
                        onChange={(e) => {
                          setComposeTo(e.target.value);
                          if (composeToError) setComposeToError(null);
                        }}
                        onBlur={() => {
                          if (composeTo.trim()) {
                            setComposeToError(validateComposeTo(composeTo));
                          }
                        }}
                        placeholder="participant@example.com, teammate@example.com"
                        className={`min-h-12 w-full rounded-xl border-2 px-3 py-2 text-base text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] ${
                          composeToError
                            ? 'border-red-600 bg-red-50 dark:bg-red-950/55'
                            : 'border-border-subtle bg-surface-page'
                        }`}
                      />
                      {composeToError ? (
                        <p
                          id="compose-to-error"
                          className="text-xs font-semibold text-red-700 dark:text-red-300"
                        >
                          Error: {composeToError}
                        </p>
                      ) : composeRecipientList.length > 0 ? (
                        <p className="text-xs text-ink-secondary">
                          {composeRecipientList.length} unique recipient
                          {composeRecipientList.length === 1 ? '' : 's'} queued
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="compose-subject"
                        className="text-xs sm:text-sm font-bold text-ink-primary"
                      >
                        Subject <span aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={composeSubjectRef}
                        id="compose-subject"
                        name="subject"
                        type="text"
                        required
                        maxLength={200}
                        enterKeyHint="next"
                        aria-invalid={composeSubjectError ? 'true' : 'false'}
                        aria-describedby={
                          composeSubjectError
                            ? 'compose-subject-error'
                            : undefined
                        }
                        value={composeSubject}
                        onChange={(e) => {
                          setComposeSubject(e.target.value);
                          if (composeSubjectError) setComposeSubjectError(null);
                        }}
                        onBlur={() => {
                          if (!composeSubject.trim()) return;
                          setComposeSubjectError(null);
                        }}
                        placeholder="Important update for Amdavad Hacks 2027"
                        className={`min-h-12 w-full rounded-xl border-2 px-3 py-2 text-base text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] ${
                          composeSubjectError
                            ? 'border-red-600 bg-red-50 dark:bg-red-950/55'
                            : 'border-border-subtle bg-surface-page'
                        }`}
                      />
                      {composeSubjectError && (
                        <p
                          id="compose-subject-error"
                          className="text-xs font-semibold text-red-700 dark:text-red-300"
                        >
                          Error: {composeSubjectError}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="compose-message"
                        className="text-xs sm:text-sm font-bold text-ink-primary"
                      >
                        Message <span aria-hidden="true">*</span>
                      </label>
                      <span
                        id="compose-message-hint"
                        className="text-xs text-ink-secondary"
                      >
                        Automatically wrapped in the Amdavad Hacks 2027 email
                        template and saved to the Email Preview Vault.
                      </span>
                      <textarea
                        ref={composeMessageRef}
                        id="compose-message"
                        name="message"
                        required
                        rows={7}
                        maxLength={10000}
                        aria-invalid={composeMessageError ? 'true' : 'false'}
                        aria-describedby={
                          composeMessageError
                            ? 'compose-message-hint compose-message-error'
                            : 'compose-message-hint'
                        }
                        value={composeMessage}
                        onChange={(e) => {
                          setComposeMessage(e.target.value);
                          if (composeMessageError) setComposeMessageError(null);
                        }}
                        placeholder="Namaste builders,&#10;&#10;Here is your update regarding Amdavad Hacks 2027..."
                        className={`w-full resize-y rounded-xl border-2 px-3 py-3 text-base leading-relaxed text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] ${
                          composeMessageError
                            ? 'border-red-600 bg-red-50 dark:bg-red-950/55'
                            : 'border-border-subtle bg-surface-page'
                        }`}
                      />
                      {composeMessageError && (
                        <p
                          id="compose-message-error"
                          className="text-xs font-semibold text-red-700 dark:text-red-300"
                        >
                          Error: {composeMessageError}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setTab('payments')}
                        className="text-xs sm:text-sm font-bold text-ink-secondary underline cursor-pointer hover:text-[#F97316]"
                      >
                        View sent emails in Preview Vault
                      </button>
                      <button
                        type="submit"
                        disabled={composeSending}
                        className="inline-flex items-center justify-center gap-2 min-h-12 px-6 py-2.5 rounded-xl border-2 border-ink-primary/70 bg-[#F97316] text-white text-sm sm:text-base font-bold shadow-[0_3px_0_0_#171717] cursor-pointer hover:bg-[#ea580c] disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <Send className="size-4" />
                        <span>
                          {composeSending ? 'Sending...' : 'Send Email'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Tab 4: Payments, Refunds & Email Preview Vault */}
                {tab === 'payments' && (
                  <div className="space-y-6">
                    {paymentFeedback && (
                      <div
                        role="status"
                        className={`rounded-2xl border-2 px-4 py-3 text-xs sm:text-sm font-semibold ${
                          paymentFeedback.kind === 'ok'
                            ? 'bg-green-50 dark:bg-green-950/50 border-green-600 text-green-900 dark:text-green-200'
                            : 'bg-red-50 dark:bg-red-950/55 border-red-600 text-red-900 dark:text-red-200'
                        }`}
                      >
                        {paymentFeedback.text}
                      </div>
                    )}

                    <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2
                            id="payments-table-caption"
                            className="font-bold text-lg text-ink-primary"
                          >
                            Razorpay Transactions &amp; Refund Ledger
                          </h2>
                          <p className="text-xs text-ink-secondary">
                            Use the search bar above to find any team code,
                            payer, Razorpay payment ID, or refund ID.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={syncingAllRefunds}
                          onClick={() => void handleSyncAllRefunds()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316] disabled:opacity-60"
                        >
                          <RefreshCw
                            className={`size-3.5 ${syncingAllRefunds ? 'animate-spin' : ''}`}
                          />
                          <span>
                            {syncingAllRefunds
                              ? 'Syncing Razorpay...'
                              : 'Sync Refunds from Razorpay'}
                          </span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {[
                          {
                            id: 'all' as PaymentFilterId,
                            label: `All (${payments.length})`,
                          },
                          {
                            id: 'net' as PaymentFilterId,
                            label: `Net Paid (${stats?.completedPaymentsCount ?? 0})`,
                          },
                          {
                            id: 'refunded' as PaymentFilterId,
                            label: `Refunded / Partial (${(stats?.refundedPaymentsCount ?? 0) + (stats?.partiallyRefundedPaymentsCount ?? 0)})`,
                          },
                          {
                            id: 'pending_refund' as PaymentFilterId,
                            label: `Pending Refund (${stats?.pendingRefundsCount ?? 0})`,
                          },
                          {
                            id: 'pending' as PaymentFilterId,
                            label: `Awaiting Pay (${stats?.pendingPaymentsCount ?? 0})`,
                          },
                          {
                            id: 'failed' as PaymentFilterId,
                            label: `Failed (${stats?.failedPaymentsCount ?? 0})`,
                          },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setPaymentFilter(f.id)}
                            className={`px-3 py-1 rounded-full border text-xs font-bold cursor-pointer transition-colors ${
                              paymentFilter === f.id
                                ? 'bg-[#171717] text-[#FFF9F0] border-[#171717]'
                                : 'bg-surface-page text-ink-secondary border-border-subtle hover:border-border-gold'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby="payments-table-caption"
                        className="ah-table-wrapper"
                      >
                        <table className="text-left text-xs sm:text-sm">
                          <thead className="bg-surface-page border-b-2 border-border-subtle">
                            <tr>
                              <th scope="col" className="p-3 font-bold">
                                Order &amp; Razorpay IDs
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Payer &amp; Team
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Amount / Refund
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Mode
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Status
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8D5B5]">
                            {filteredPayments.map((pay) => {
                              const rf = getRefundSummaryForPayment(pay);
                              const isSyncing =
                                syncingOrderId === pay.merchantOrderId;
                              return (
                                <tr key={pay.merchantOrderId}>
                                  <th
                                    scope="row"
                                    className="p-3 font-mono text-xs"
                                  >
                                    <div>{pay.merchantOrderId}</div>
                                    {pay.razorpayPaymentId && (
                                      <div className="text-[11px] text-ink-muted">
                                        RZP: {pay.razorpayPaymentId}
                                      </div>
                                    )}
                                    {pay.refundId && (
                                      <div className="text-[11px] text-red-600 dark:text-red-400">
                                        RFND: {pay.refundId}
                                      </div>
                                    )}
                                  </th>
                                  <td className="p-3">
                                    <div className="font-bold">
                                      {pay.payerName}
                                    </div>
                                    <div className="text-xs text-ink-secondary">
                                      {pay.teamCode} • {pay.purpose}
                                    </div>
                                  </td>
                                  <td className="p-3 tabular-nums">
                                    <div className="font-bold">
                                      ₹{pay.amountInr} ({pay.seatsPurchased}{' '}
                                      seat)
                                    </div>
                                    {rf.processedInr > 0 && (
                                      <div className="text-[11px] font-bold text-red-600 dark:text-red-400">
                                        -₹{rf.processedInr} refunded
                                      </div>
                                    )}
                                    {rf.pendingInr > 0 && (
                                      <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                                        ₹{rf.pendingInr} refund pending
                                      </div>
                                    )}
                                  </td>
                                  <td className="p-3 text-xs uppercase">
                                    {pay.providerMode} ({pay.providerEnv})
                                  </td>
                                  <td className="p-3 space-y-1">
                                    <span
                                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                        pay.status === 'COMPLETED'
                                          ? 'bg-green-100 dark:bg-green-900/55 text-green-800 dark:text-green-200'
                                          : pay.status === 'REFUNDED'
                                            ? 'bg-red-100 dark:bg-red-900/55 text-red-700 dark:text-red-300'
                                            : pay.status ===
                                                'PARTIALLY_REFUNDED'
                                              ? 'bg-orange-100 dark:bg-orange-900/55 text-orange-800 dark:text-orange-200'
                                              : pay.status === 'FAILED'
                                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                                                : 'bg-amber-100 dark:bg-amber-900/55 text-amber-800 dark:text-amber-200'
                                      }`}
                                    >
                                      {pay.status}
                                    </span>
                                    {pay.refundStatus && (
                                      <div className="text-[10px] font-bold uppercase text-ink-secondary">
                                        Refund: {pay.refundStatus}
                                      </div>
                                    )}
                                  </td>
                                  <td className="p-3 whitespace-nowrap space-x-1.5">
                                    {rf.canRefund && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openRefundForPayment(pay)
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-300 dark:border-red-700/70 bg-red-50 dark:bg-red-950/55 text-xs font-bold text-red-700 dark:text-red-300 cursor-pointer hover:bg-red-100"
                                      >
                                        <RotateCcw className="size-3" />
                                        <span>Refund</span>
                                      </button>
                                    )}
                                    {pay.razorpayPaymentId &&
                                      pay.razorpayPaymentId.startsWith(
                                        'pay_'
                                      ) && (
                                        <button
                                          type="button"
                                          disabled={isSyncing}
                                          onClick={() =>
                                            void handleSyncRefundsForPayment(
                                              pay
                                            )
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-gold bg-surface-page text-xs font-bold text-ink-primary cursor-pointer hover:border-[#F97316] disabled:opacity-60"
                                        >
                                          <RefreshCw
                                            className={`size-3 ${isSyncing ? 'animate-spin' : ''}`}
                                          />
                                          <span>Sync</span>
                                        </button>
                                      )}
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredPayments.length === 0 && (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="p-6 text-center text-xs text-ink-muted"
                                >
                                  No payments match the current search or
                                  filter.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      <p className="text-[11px] text-ink-secondary border-t border-border-subtle pt-3">
                        Automatic webhook endpoint:{' '}
                        <code className="font-mono font-semibold">
                          POST /api/payments/razorpay/webhook
                        </code>{' '}
                        (events: <code>refund.created</code>,{' '}
                        <code>refund.processed</code>,{' '}
                        <code>refund.failed</code>,{' '}
                        <code>payment.captured</code>,{' '}
                        <code>payment.failed</code>). Requires{' '}
                        <code>RAZORPAY_WEBHOOK_SECRET</code> set in Cloudflare
                        Worker secrets; until then, use the{' '}
                        <strong>Sync Refunds from Razorpay</strong> button
                        above.
                      </p>
                    </div>

                    {/* Email Preview Vault */}
                    <div className="rounded-3xl border-2 border-border-gold bg-surface-card p-5 sm:p-6">
                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby="emails-table-caption"
                        className="ah-table-wrapper"
                      >
                        <table className="text-left text-xs sm:text-sm">
                          <caption
                            id="emails-table-caption"
                            className="text-left font-bold text-lg text-ink-primary mb-3"
                          >
                            Confirmation Emails &amp; Preview Vault
                          </caption>
                          <thead className="bg-surface-page border-b-2 border-border-subtle">
                            <tr>
                              <th scope="col" className="p-3 font-bold">
                                Recipient
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Subject
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Provider
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Status
                              </th>
                              <th scope="col" className="p-3 font-bold">
                                Inspect
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8D5B5]">
                            {emailLogs.map((log) => (
                              <tr key={log._id}>
                                <td className="p-3 font-semibold">{log.to}</td>
                                <td className="p-3">
                                  <div>{log.subject}</div>
                                  {log.from && (
                                    <div className="text-[11px] text-ink-secondary">
                                      From: {log.from}
                                    </div>
                                  )}
                                </td>
                                <td className="p-3 text-xs">{log.provider}</td>
                                <td className="p-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                      log.status === 'sent'
                                        ? 'bg-green-100 dark:bg-green-900/55 text-green-800 dark:text-green-200'
                                        : log.status === 'failed'
                                          ? 'bg-red-100 dark:bg-red-900/55 text-red-700 dark:text-red-300'
                                          : 'bg-amber-100 dark:bg-amber-900/55 text-amber-800 dark:text-amber-200'
                                    }`}
                                  >
                                    {log.status}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <button
                                    type="button"
                                    onClick={() => openEmailPreview(log)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-gold text-xs font-bold cursor-pointer hover:border-[#F97316]"
                                  >
                                    <Eye className="size-3.5" />
                                    <span>Preview HTML</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 5: Razorpay & Email Keys Configuration Interface */}
                {tab === 'keys' && (
                  <form onSubmit={handleSaveKeys} className="space-y-6">
                    {keysStatus && (
                      <div
                        role="status"
                        className="rounded-2xl bg-surface-tint border-2 border-[#F97316] px-5 py-3.5 text-sm font-bold text-ink-primary"
                      >
                        {keysStatus}
                      </div>
                    )}

                    {/* Event Controls */}
                    <section className="rounded-3xl border-2 border-border-gold bg-surface-card p-6 sm:p-8 space-y-5">
                      <h2 className="font-bold text-xl text-ink-primary">
                        Hackathon Pricing &amp; Registration Controls
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <label
                            htmlFor="ev-price"
                            className="block text-xs font-bold mb-1"
                          >
                            Ticket Price (₹ / Person)
                          </label>
                          <input
                            id="ev-price"
                            type="number"
                            min={1}
                            value={ticketPriceInr}
                            onChange={(e) =>
                              setTicketPriceInr(Number(e.target.value))
                            }
                            className="w-full px-3 py-2.5 rounded-xl border border-border-subtle text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="ev-max"
                            className="block text-xs font-bold mb-1"
                          >
                            Max Team Size (1–4)
                          </label>
                          <input
                            id="ev-max"
                            type="number"
                            min={1}
                            max={4}
                            value={maxTeamSize}
                            onChange={(e) =>
                              setMaxTeamSize(Number(e.target.value))
                            }
                            className="w-full px-3 py-2.5 rounded-xl border border-border-subtle text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="ev-dates"
                            className="block text-xs font-bold mb-1"
                          >
                            Event Dates Label
                          </label>
                          <input
                            id="ev-dates"
                            type="text"
                            value={eventDatesText}
                            onChange={(e) => setEventDatesText(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-border-subtle text-sm"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="ev-venue"
                            className="block text-xs font-bold mb-1"
                          >
                            Venue Label
                          </label>
                          <input
                            id="ev-venue"
                            type="text"
                            value={venueText}
                            onChange={(e) => setVenueText(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-border-subtle text-sm"
                          />
                        </div>
                      </div>

                      <div className="rounded-2xl bg-surface-page border border-border-gold/70 p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="ev-prize-pool"
                            className="block text-xs font-bold text-ink-primary"
                          >
                            Prize Pool Label (updates across the whole site)
                          </label>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-tint border border-[#F97316]/50 text-ink-accent text-xs font-extrabold">
                            Preview: {formatPrizePoolInr(prizePoolInput)}
                          </span>
                        </div>
                        <input
                          id="ev-prize-pool"
                          type="text"
                          maxLength={60}
                          value={prizePoolInput}
                          onChange={(e) => setPrizePoolInput(e.target.value)}
                          placeholder="e.g. 15+ Lakhs, 13 Lakh+, or 1500000"
                          className="w-full sm:max-w-md px-3 py-2.5 rounded-xl border border-border-subtle bg-surface-input text-sm font-bold"
                        />
                        <p className="text-[11px] text-ink-muted">
                          Enter text like <strong>15+ Lakhs</strong>,{' '}
                          <strong>13 Lakh+</strong>, or an exact number like{' '}
                          <strong>1500000</strong> (auto-formatted as
                          ₹15,00,000).
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-6">
                        <label className="flex items-center gap-2.5 text-sm font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={registrationOpen}
                            onChange={(e) =>
                              setRegistrationOpen(e.target.checked)
                            }
                            className="size-4 accent-[#F97316]"
                          />
                          <span>Registrations Open Publicly</span>
                        </label>

                        <label className="flex items-center gap-2.5 text-sm font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allowVolunteerSelfSignup}
                            onChange={(e) =>
                              setAllowVolunteerSelfSignup(e.target.checked)
                            }
                            className="size-4 accent-[#F97316]"
                          />
                          <span>Allow Volunteer Self-Signup (/volunteer)</span>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <Button
                          type="submit"
                          variant="primary"
                          disabled={savingKeys}
                          className="py-3 px-7 flex items-center gap-2 font-bold"
                        >
                          <Save className="size-4" />
                          <span>
                            {savingKeys ? 'Saving...' : 'Save Settings'}
                          </span>
                        </Button>
                      </div>
                    </section>
                  </form>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Native <dialog> Email Preview Modal */}
      <dialog
        ref={previewDialogRef}
        aria-labelledby="email-preview-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === previewDialogRef.current) {
            previewDialogRef.current?.close();
          }
        }}
        className="m-auto w-full max-w-3xl rounded-3xl border-2 border-border-gold bg-surface-card p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface-page">
          <div>
            <h1
              id="email-preview-title"
              className="font-bold text-base text-ink-primary"
            >
              {previewEmail?.subject || 'Email Preview'}
            </h1>
            <p className="text-xs text-ink-secondary">
              To: {previewEmail?.to} • Provider: {previewEmail?.provider}
            </p>
          </div>
          <form method="dialog">
            <button
              value="close"
              autoFocus
              className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </form>
        </div>
        {previewEmail && (
          <iframe
            title="Confirmation Email Preview"
            srcDoc={previewEmail.htmlBody}
            sandbox=""
            className="w-full h-[520px] border-0 bg-surface-card"
          />
        )}
      </dialog>

      {/* Native <dialog> Volunteer Discount / PIN Modal */}
      <dialog
        ref={volEditDialogRef}
        aria-labelledby="vol-edit-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === volEditDialogRef.current) {
            volEditDialogRef.current?.close();
          }
        }}
        className="m-auto w-full max-w-md rounded-3xl border-2 border-border-gold bg-surface-card p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface-page">
          <div>
            <h1
              id="vol-edit-title"
              className="font-bold text-base text-ink-primary"
            >
              Edit Volunteer {editingVol?.code}
            </h1>
            <p className="text-xs text-ink-secondary">{editingVol?.name}</p>
          </div>
          <form method="dialog">
            <button
              value="close"
              className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </form>
        </div>
        {editingVol && (
          <form onSubmit={handleUpdateVolunteer} className="p-6 space-y-4">
            <div>
              <label
                htmlFor="edit-vol-dtype"
                className="block text-xs font-bold mb-1"
              >
                Discount Type
              </label>
              <select
                id="edit-vol-dtype"
                value={editDiscountType}
                onChange={(e) =>
                  setEditDiscountType(e.target.value as VolunteerDiscountType)
                }
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              >
                <option value="none">Tracking Only (₹0 off)</option>
                <option value="flat_per_seat">Flat ₹ Off Per Ticket</option>
                <option value="percent">Percentage % Off</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="edit-vol-dval"
                className="block text-xs font-bold mb-1"
              >
                Discount Value ({editDiscountType === 'percent' ? '%' : '₹'})
              </label>
              <input
                id="edit-vol-dval"
                type="number"
                min={0}
                max={editDiscountType === 'percent' ? 99 : 500}
                disabled={editDiscountType === 'none'}
                value={editDiscountType === 'none' ? '0' : editDiscountValue}
                onChange={(e) => setEditDiscountValue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm disabled:bg-surface-subtle"
              />
            </div>
            <div>
              <label
                htmlFor="edit-vol-pin"
                className="block text-xs font-bold mb-1"
              >
                Reset Passcode / PIN (optional, min 6 chars)
              </label>
              <input
                id="edit-vol-pin"
                type="text"
                minLength={6}
                value={editNewPin}
                onChange={(e) => setEditNewPin(e.target.value)}
                placeholder="Leave blank to keep existing PIN"
                className="w-full px-3 py-2 rounded-xl border border-border-subtle font-mono text-sm"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              disabled={editVolSaving}
              className="w-full py-2.5 text-sm font-bold"
            >
              {editVolSaving ? 'Saving...' : 'Save Volunteer Changes'}
            </Button>
          </form>
        )}
      </dialog>

      {/* Native <dialog> Admin Team Management Modal */}
      <dialog
        ref={teamEditDialogRef}
        aria-labelledby="team-edit-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === teamEditDialogRef.current) {
            teamEditDialogRef.current?.close();
          }
        }}
        className="m-auto w-full max-w-md rounded-3xl border-2 border-border-gold bg-surface-card p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface-page">
          <div>
            <h1
              id="team-edit-title"
              className="font-bold text-base text-ink-primary"
            >
              Manage Team {editingTeam?.teamCode}
            </h1>
            <p className="text-xs text-ink-secondary">
              {editingTeam?.teamName}
            </p>
          </div>
          <form method="dialog">
            <button
              value="close"
              className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </form>
        </div>
        {editingTeam && (
          <form
            onSubmit={(e) => void handleSaveAdminTeam(e, false)}
            className="p-6 space-y-4"
          >
            <div>
              <label
                htmlFor="adm-team-track"
                className="block text-xs font-bold mb-1"
              >
                Innovation Track
              </label>
              <select
                id="adm-team-track"
                value={editTeamTrackId}
                onChange={(e) => setEditTeamTrackId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-card text-sm"
              >
                {tracksConfig.tracks.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="adm-team-project"
                className="block text-xs font-bold mb-1"
              >
                Project Title
              </label>
              <input
                id="adm-team-project"
                type="text"
                maxLength={120}
                value={editTeamProjectTitle}
                onChange={(e) => setEditTeamProjectTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="adm-team-max"
                className="block text-xs font-bold mb-1"
              >
                Max Team Size (min{' '}
                {Math.max(editingTeam.claimedSeats, editingTeam.paidSeats)})
              </label>
              <input
                id="adm-team-max"
                type="number"
                min={Math.max(editingTeam.claimedSeats, editingTeam.paidSeats)}
                max={maxTeamSize}
                value={editTeamMaxSize}
                onChange={(e) => setEditTeamMaxSize(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-border-subtle text-sm font-bold"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={editTeamSelfPay}
                onChange={(e) => setEditTeamSelfPay(e.target.checked)}
                className="size-4 accent-[#F97316]"
              />
              <span>
                Allow teammates to join &amp; self-pay via invite link
              </span>
            </label>
            <div className="flex flex-col gap-2 pt-1">
              <Button
                type="submit"
                variant="primary"
                disabled={editTeamSaving}
                className="w-full py-2.5 text-sm font-bold"
              >
                {editTeamSaving ? 'Saving...' : 'Save Team Changes'}
              </Button>
              <button
                type="button"
                disabled={editTeamSaving}
                onClick={(e) => void handleSaveAdminTeam(e, true)}
                className="w-full py-2 rounded-xl border border-[#C2410C] text-ink-accent text-xs font-bold cursor-pointer hover:bg-surface-tint"
              >
                Save &amp; Rotate Invite Link Token
              </button>
            </div>
          </form>
        )}
      </dialog>
      {/* Native <dialog> Admin Refund Modal */}
      <dialog
        ref={refundDialogRef}
        aria-labelledby="refund-dialog-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === refundDialogRef.current) {
            refundDialogRef.current?.close();
          }
        }}
        className="m-auto w-full max-w-md rounded-3xl border-2 border-red-300 dark:border-red-700/70 bg-surface-card p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle bg-surface-page">
          <div>
            <h1
              id="refund-dialog-title"
              className="font-bold text-base text-ink-primary"
            >
              Issue Razorpay Refund
            </h1>
            <p className="text-xs text-ink-secondary">
              {refundTarget?.teamCode} • {refundTarget?.payerName}
            </p>
          </div>
          <form method="dialog">
            <button
              value="close"
              className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </form>
        </div>
        {refundTarget &&
          (() => {
            const rfSummary = getRefundSummaryForPayment(refundTarget);
            return (
              <form onSubmit={handleSubmitRefund} className="p-6 space-y-4">
                {refundCandidates.length > 1 && (
                  <div>
                    <label
                      htmlFor="rf-select-payment"
                      className="block text-xs font-bold mb-1"
                    >
                      Select Payment
                    </label>
                    <select
                      id="rf-select-payment"
                      value={refundTarget.merchantOrderId}
                      onChange={(e) => {
                        const found = refundCandidates.find(
                          (c) => c.merchantOrderId === e.target.value
                        );
                        if (found) {
                          const s = getRefundSummaryForPayment(found);
                          setRefundTarget(found);
                          setRefundAmountInput(s.remainingInr.toFixed(2));
                          setRefundDialogError(null);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-input text-xs font-mono"
                    >
                      {refundCandidates.map((c) => {
                        const s = getRefundSummaryForPayment(c);
                        return (
                          <option
                            key={c.merchantOrderId}
                            value={c.merchantOrderId}
                          >
                            {c.razorpayPaymentId} — ₹{s.remainingInr.toFixed(2)}{' '}
                            left ({c.purpose})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div className="rounded-xl bg-surface-page border border-border-subtle p-3.5 text-xs space-y-1 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Razorpay Payment</span>
                    <span className="font-mono font-bold text-ink-primary">
                      {refundTarget.razorpayPaymentId}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Original Paid</span>
                    <span className="font-bold text-ink-primary">
                      ₹{refundTarget.amountInr}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">
                      Already Refunded / Pending
                    </span>
                    <span className="font-bold text-red-600 dark:text-red-400">
                      ₹{rfSummary.processedInr + rfSummary.pendingInr}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border-subtle pt-1">
                    <span className="font-bold text-ink-primary">
                      Max Refundable
                    </span>
                    <span className="font-extrabold text-[#16A34A]">
                      ₹{rfSummary.remainingInr.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRefundType('full');
                      setRefundAmountInput(rfSummary.remainingInr.toFixed(2));
                    }}
                    className={`flex-1 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                      refundType === 'full'
                        ? 'border-red-600 bg-red-50 dark:bg-red-950/55 text-red-700 dark:text-red-300'
                        : 'border-border-subtle bg-surface-page text-ink-secondary'
                    }`}
                  >
                    Full Refund (₹{rfSummary.remainingInr.toFixed(2)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundType('partial')}
                    className={`flex-1 py-2 rounded-xl border-2 text-xs font-bold cursor-pointer ${
                      refundType === 'partial'
                        ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/55 text-amber-800 dark:text-amber-200'
                        : 'border-border-subtle bg-surface-page text-ink-secondary'
                    }`}
                  >
                    Partial Refund
                  </button>
                </div>

                {refundType === 'partial' && (
                  <div>
                    <label
                      htmlFor="rf-amount-inr"
                      className="block text-xs font-bold mb-1"
                    >
                      Refund Amount (₹)
                    </label>
                    <input
                      id="rf-amount-inr"
                      type="number"
                      step="0.01"
                      min={1}
                      max={rfSummary.remainingInr}
                      required
                      value={refundAmountInput}
                      onChange={(e) => setRefundAmountInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-input text-sm font-bold tabular-nums"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="rf-speed"
                    className="block text-xs font-bold mb-1"
                  >
                    Processing Speed
                  </label>
                  <select
                    id="rf-speed"
                    value={refundSpeed}
                    onChange={(e) =>
                      setRefundSpeed(e.target.value as 'normal' | 'optimum')
                    }
                    className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-input text-sm"
                  >
                    <option value="normal">Normal (5–7 business days)</option>
                    <option value="optimum">
                      Optimum / Instant (where eligible)
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rf-reason"
                    className="block text-xs font-bold mb-1"
                  >
                    Reason / Internal Note (optional)
                  </label>
                  <input
                    id="rf-reason"
                    type="text"
                    maxLength={200}
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="e.g. Duplicate payment or team withdrew"
                    className="w-full px-3 py-2 rounded-xl border border-border-subtle bg-surface-input text-sm"
                  />
                </div>

                {refundType === 'full' && (
                  <p className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/70 px-3 py-2 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                    When a full refund processes, the linked ticket QR check-in
                    is blocked automatically and MongoDB + Firestore records are
                    updated.
                  </p>
                )}

                {refundDialogError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-50 dark:bg-red-950/55 border border-red-300 dark:border-red-700/70 px-3 py-2 text-xs font-bold text-red-700 dark:text-red-300"
                  >
                    {refundDialogError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={refundSubmitting}
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {refundSubmitting
                    ? 'Submitting to Razorpay...'
                    : `Confirm ${refundType === 'full' ? 'Full' : 'Partial'} Refund`}
                </button>
              </form>
            );
          })()}
      </dialog>
    </main>
  );
}
