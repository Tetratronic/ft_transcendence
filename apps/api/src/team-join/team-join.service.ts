import { NotificationsService } from '../notifications/notifications.service';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RequestType, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TeamJoinService {
  constructor(private readonly prisma: PrismaService, private readonly notifications: NotificationsService) {}

  private async resolveTeam(
    idOrSlug: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const team = await db.teams.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      select: { id: true, name: true, status: true},
    });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  // Only OWNER or ADMIN of THIS team. Pass `tx` to run inside a transaction.
  
  private async assertCanManage(
    teamId: string,
    actorId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
  
    const actor = await db.teamMember.findFirst({
      where: { team_id: teamId, User_id: actorId, role: { in: [Role.OWNER, Role.ADMIN] } },
    });
    
    if (!actor) throw new ForbiddenException('Only team admins can do this');
  }

  // ---------- User asks to join ----------
  async create(teamIdOrSlug: string, userId: string) {
    const EXPIRE_DAYS = 9;
    const DAY_MS = 24 * 60 * 60 * 1000;
  
    const team = await this.resolveTeam(teamIdOrSlug);
    const teamId = team.id;
    // One-team rule (delete these 3 lines if users may join several teams)
    if (!team.status)
        throw new ConflictException("This team is closed and not accepting join requests ");
    const inTeam = await this.prisma.teamMember.findFirst({ where: { User_id: userId } });
  
    if (inTeam?.team_id == team.id) throw new ConflictException('You are already in a team');

    const existing = await this.prisma.teamJoin.findUnique({
      where: { teamId_senderId: { teamId, senderId: userId } },
    });
    if (existing?.status === RequestType.PENDING) {
      throw new ConflictException('Request already sent');
    }

    try {
      return await this.prisma.teamJoin.upsert({
        where: { teamId_senderId: { teamId, senderId: userId } },
        update: { status: RequestType.PENDING, createdAt: new Date() },
        create: { teamId, senderId: userId, expireDate: new Date(Date.now() + DAY_MS * EXPIRE_DAYS) }, 
        select: {
          id: true,
          status: true,
          createdAt: true,
          team: { select: { id: true, name: true } },        // check the real column name on Teams
          sender: { select: { id: true, username: true } },
        },
      });
    } catch (e) {
      // two simultaneous clicks: the unique constraint catches the second one
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Request already sent');
      }
      throw e;
    }
  }

  // ---------- Admin lists requests ----------
  async findAll(teamIdOrSlug: string, actorId: string, status: RequestType = RequestType.PENDING) {
    const team = await this.resolveTeam(teamIdOrSlug);
    const teamId = team.id;

    await this.assertCanManage(teamId, actorId);

    return this.prisma.teamJoin.findMany({
      where: { teamId, status },
      select: {
        id: true,
        status: true,
        createdAt: true,
        sender: { select: { id: true, username: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  // ---------- Admin accepts ----------
  async acceptJoin( requestId: string, teamIdOrSlug: string, actorId: string) {
    return this.notifications.withNotification(async (tx) => {
      const team = await this.resolveTeam(teamIdOrSlug, tx);
      const teamId = team.id;

      await this.assertCanManage(teamId, actorId, tx);

      const request = await tx.teamJoin.findUnique({ where: { id: requestId }, include: { team: { select: { name: true } } } });
      
      if (!request || request.teamId !== teamId || request.status !== RequestType.PENDING) {
        throw new NotFoundException('Pending request not found');
      }
      if (request.expireDate.getTime() < Date.now()){
        throw new ConflictException('this request is expired')
      }

      const inTeam = await tx.teamMember.findFirst({ where: { User_id: request.senderId } });
      if (inTeam) throw new ConflictException('This user is already in a team');

      const { count } = await tx.teamJoin.updateMany({
        where: { id: requestId, status: RequestType.PENDING },
        data: { status: RequestType.ACCEPTED },
      });
      if (count === 0) throw new ConflictException('Request was already answered');

      try {
        const result = await tx.teamMember.create({
          data: { team_id: teamId, User_id: request.senderId, role: Role.USER },
        });
        return {
          result,
          notice: {
            actorId,
            recipientId: request.senderId,
            text: `accepted your request to join ${request.team.name}.`,
            href: `/team/${teamId}`,
          },
        };
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
          throw new ConflictException('This user is already in the team');
        }
        throw e;
      }
    });
  }

  // ---------- Admin rejects ----------
  async rejectRequest(teamIdOrSlug: string, requestId: string, actorId: string) {
    const team = await this.resolveTeam(teamIdOrSlug);
    const teamId = team.id;

    await this.assertCanManage(teamId, actorId);

    return this.notifications.withNotification(async (tx) => {
      const [request] = await tx.teamJoin.updateManyAndReturn({
        where: { id: requestId, teamId, status: RequestType.PENDING },
        data: { status: RequestType.REJECTED },
        include: { team: { select: { name: true } } },
      });
      if (!request) throw new NotFoundException('Pending request not found');
      return {
        result: { id: requestId, status: RequestType.REJECTED },
        notice: {
          actorId,
          recipientId: request.senderId,
          text: `declined your request to join ${request.team.name}.`,
          href: `/team/${teamId}`,
        },
      };
    });
  }


async cancelRequest(teamIdOrSlug: string, userId: string) {
  const team = await this.resolveTeam(teamIdOrSlug);
  const teamId = team.id;

  const request = await this.prisma.teamJoin.findUnique({
    where: { teamId_senderId: { teamId, senderId: userId } },
  });
  if (!request) throw new NotFoundException('Request not found');

  if (request.status === RequestType.ACCEPTED) {
    throw new ConflictException('This request was already accepted');
  }
  if (request.status !== RequestType.PENDING) {
    throw new ConflictException('This request is no longer pending');
  }

  // status in the where clause guards against an admin answering at the same moment
  const { count } = await this.prisma.teamJoin.updateMany({
    where: { id: request.id, status: RequestType.PENDING },
    data: { status: RequestType.CANCELED },
  });
  if (count === 0) throw new ConflictException('This request was just answered');

  return { id: request.id, status: RequestType.CANCELED };
}
}
