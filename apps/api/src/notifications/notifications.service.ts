import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SocketGateway } from '../websocket/websocket.gateway';

type Notice = Pick<
  Prisma.NotificationUncheckedCreateInput,
  'actorId' | 'recipientId' | 'text' | 'href' | 'likedPostId'
>;

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sockets: SocketGateway,
  ) {}

  // Commit the action and inbox entry together, then wake the recipient's connected tabs.
  async withNotification<T>(
    write: (
      tx: Prisma.TransactionClient,
    ) => Promise<{ result: T; notice?: Notice }>,
  ): Promise<T> {
    const { result, notice } = await this.prisma.$transaction(async (tx) => {
      const { result, notice } = await write(tx);
      if (!notice || notice.actorId === notice.recipientId) return { result };
      const { count } = await tx.notification.createMany({ data: notice, skipDuplicates: true });
      return { result, notice: count ? notice : undefined };
    });
    if (notice) this.sockets.notifyUser(notice.recipientId, notice.href);
    return result;
  }

  async list(recipientId: string) {
    const where = { recipientId };
    const [items, unreadCount] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: [{ read: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
        take: 30,
        select: {
          id: true,
          text: true,
          href: true,
          read: true,
          createdAt: true,
          actor: { select: { username: true } },
        },
      }),
      this.prisma.notification.count({ where: { recipientId, read: false } }),
    ]);
    return { items, unreadCount };
  }

  async markRead(recipientId: string, id?: string) {
    const { count } = await this.prisma.notification.updateMany({
      where: { recipientId, id, read: false },
      data: { read: true },
    });
    if (count) this.sockets.notifyUser(recipientId);
  }
}
