import { TeamService } from './team.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { NotificationsService } from '../notifications/notifications.service';
import type { AvatarService } from '../avatar/avatar.service';

describe('TeamService.findMyTeams', () => {
  it('returns teams where the user is owner or member, ordered newest first', async () => {
    const teams = [{ id: 'team-1', name: 'Ring Zero', slug: 'ring-zero', status: true }];
    const findMany = jest.fn().mockResolvedValue(teams);
    const prisma = { teams: { findMany } } as unknown as PrismaService;
    const service = new TeamService(
      prisma,
      {} as NotificationsService,
      {} as AvatarService,
    );

    await expect(service.findMyTeams('user-1')).resolves.toEqual(teams);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { Owner_id: 'user-1' },
          { member: { some: { User_id: 'user-1' } } },
        ],
      },
      orderBy: { created: 'desc' },
    });
  });
});
