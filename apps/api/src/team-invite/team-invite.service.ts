import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RequestType, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { error, profile } from 'node:console';
// import { ConflictException, NotFoundException } from '@nestjs/common';

const EXPIRE_DAYS = 9;
const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class TeamInviteService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertCanManage(teamId: string, actorId: string) {
    const actor = await this.prisma.teamMember.findFirst({
      where: { team_id: teamId, User_id: actorId, role: { in: [Role.OWNER, Role.ADMIN] } },
    });
    if (!actor) throw new ForbiddenException('Only team admins can do this');
  }

  async create(teamId: string, userId: string, actorId: string) {
    console.log(teamId, userId, actorId);
    const team = await this.prisma.teams.findUnique({ where: { id: teamId } });
    if (!team) throw new NotFoundException('Team not found');

    await this.assertCanManage(teamId, actorId);

    const isMember = await this.prisma.teamMember.findFirst({
      where: { User_id: userId, team_id: teamId },
    });
    if (isMember) throw new ConflictException('User is already in this team');

    const invitee = await this.prisma.userProfile.findUnique({ where: { id: userId } });
    if (!invitee) throw new NotFoundException('User not found');
    const key = { teamId_inviteeId: { teamId, inviteeId: userId } };
    const existing = await this.prisma.teamInvitation.findUnique({ where: key });
    if (existing?.status === RequestType.PENDING && existing.expireDate > new Date()) {
      throw new ConflictException('An invitation is already pending');
    }

    const expireDate = new Date(Date.now() + DAY_MS * EXPIRE_DAYS);
    


    try{
      return await this.prisma.teamInvitation.upsert({
        where: key,
        update: { status: RequestType.PENDING, inviterId: actorId, expireDate },
        create: { teamId, inviteeId: invitee.id_user, inviterId: actorId, expireDate },
      });
      
    }catch(error){
        return error
    }
  }

  async reject(requestId: string, userId: string) {
    const { count } = await this.prisma.teamInvitation.updateMany({
      where: { id: requestId, inviteeId: userId, status: RequestType.PENDING },
      data: { status: RequestType.REJECTED },
    });
    if (count === 0) throw new NotFoundException('Pending request not found');
    return { id: requestId, status: RequestType.REJECTED };
  }

  async acceptInvitation(requestId: string, userId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const invite = await tx.teamInvitation.findFirst({
          where: {
            id: requestId,
            inviteeId: userId,
            status: RequestType.PENDING,
            expireDate: { gt: new Date() },
          },
        });
        if (!invite) throw new NotFoundException('Pending request not found');

        await tx.teamInvitation.update({
          where: { id: invite.id },
          data: { status: RequestType.ACCEPTED },
        });

        return tx.teamMember.create({
          data: { User_id: userId, team_id: invite.teamId },
        });
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('You are already in this team');
      }
      throw e;
    }
  }

  async cancelRequest(teamId: string, id: string, actorId: string) {
    await this.assertCanManage(teamId, actorId);

    const { count } = await this.prisma.teamInvitation.updateMany({
      where: { id, teamId, status: RequestType.PENDING },
      data: { status: RequestType.CANCELED },
    });
    if (count === 0) throw new NotFoundException('Pending invitation not found');
    return { id, status: RequestType.CANCELED };
  }

  async remove(id: string, actorId: string) {
    const invite = await this.prisma.teamInvitation.findUnique({ where: { id } });
    if (!invite) throw new NotFoundException('Invitation not found');

    await this.assertCanManage(invite.teamId, actorId);

    const removable: RequestType[] = [RequestType.REJECTED, RequestType.CANCELED];
    if (!removable.includes(invite.status)) {
      throw new ConflictException('Only rejected or canceled invitations can be deleted');
    }
    return this.prisma.teamInvitation.delete({ where: { id } });
  }

  async teamRequest(teamId: string, actorId: string) {
    await this.assertCanManage(teamId, actorId);
    return this.prisma.teamInvitation.findMany({ where: { teamId } });
  }

  async userGetHisRequest(userId: string) {

  return await this.prisma.teamInvitation.findMany({ where: { inviteeId: userId, status: RequestType.PENDING } });
   
   
  }
}
