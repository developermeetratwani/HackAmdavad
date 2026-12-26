import { NextRequest, NextResponse } from 'next/server';
import { tracksConfig } from '@/config/tracks';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { generateSecureToken } from '@/lib/crypto-utils';
import { getDatabaseName, withMongoDb } from '@/lib/mongodb';
import { getEffectiveIntegrations } from '@/lib/settings';
import { safeReadJson } from '@/lib/validation';
import { TeamDoc } from '@/types/registration';

export async function PATCH(req: NextRequest) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'Database not configured.' },
        { status: 503 }
      );
    }

    const body = await safeReadJson<{
      teamCode?: string;
      allowSelfPayJoin?: boolean;
      maxTeamSize?: number;
      trackId?: string;
      projectTitle?: string;
      regenerateInvite?: boolean;
    }>(req);

    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const teamCode = body.teamCode?.trim().toUpperCase() || '';
    if (!teamCode) {
      return NextResponse.json(
        { error: 'teamCode is required.' },
        { status: 400 }
      );
    }

    const result = await withMongoDb(getDatabaseName(), async (db) => {
      if (!(await isAdminAuthenticated(req, db))) {
        return { ok: false, status: 401, error: 'Unauthorized.' };
      }

      const team = await db
        .collection<TeamDoc>('teams')
        .findOne({ teamCode, status: 'confirmed' });
      if (!team) {
        return { ok: false, status: 404, error: 'Team not found.' };
      }

      const cfg = await getEffectiveIntegrations(db);
      const setPayload: Partial<TeamDoc> = {
        updatedAt: new Date(),
      };

      if (typeof body.allowSelfPayJoin === 'boolean') {
        setPayload.allowSelfPayJoin = body.allowSelfPayJoin;
      }
      if (typeof body.projectTitle === 'string') {
        setPayload.projectTitle = body.projectTitle.trim().slice(0, 120);
      }
      if (typeof body.trackId === 'string') {
        const track = tracksConfig.tracks.find((t) => t.id === body.trackId);
        if (!track) {
          return { ok: false, status: 400, error: 'Invalid trackId.' };
        }
        setPayload.trackId = track.id;
        setPayload.trackTitle = track.title;
      }
      if (
        typeof body.maxTeamSize === 'number' &&
        Number.isFinite(body.maxTeamSize)
      ) {
        const clamped = Math.min(
          cfg.maxTeamSize,
          Math.max(
            team.claimedSeats,
            team.paidSeats,
            Math.round(body.maxTeamSize)
          )
        );
        setPayload.maxTeamSize = clamped;
        setPayload.participationType = clamped > 1 ? 'team' : 'solo';
      }
      if (body.regenerateInvite) {
        setPayload.inviteToken = generateSecureToken(12);
      }

      const updated = await db
        .collection<TeamDoc>('teams')
        .findOneAndUpdate(
          { teamCode },
          { $set: setPayload },
          { returnDocument: 'after' }
        );

      return { ok: true, status: 200, team: updated };
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      ok: true,
      team: result.team
        ? {
            teamCode: result.team.teamCode,
            teamName: result.team.teamName,
            participationType: result.team.participationType,
            maxTeamSize: result.team.maxTeamSize,
            paidSeats: result.team.paidSeats,
            claimedSeats: result.team.claimedSeats,
            allowSelfPayJoin: result.team.allowSelfPayJoin,
            trackId: result.team.trackId,
            trackTitle: result.team.trackTitle,
            projectTitle: result.team.projectTitle,
            inviteToken: result.team.inviteToken,
          }
        : null,
    });
  } catch (err) {
    console.error('Admin team PATCH error:', err);
    return NextResponse.json(
      { error: 'Unable to update team.' },
      { status: 500 }
    );
  }
}
