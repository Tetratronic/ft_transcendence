import { NotificationsService } from './notifications.service';
import { LikesService } from '../likes/likes.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { SocketGateway } from '../websocket/websocket.gateway';

const notice = {
  actorId: 'alice',
  recipientId: 'bob',
  text: 'sent you a friend request.',
  href: '/friends',
};

function setup(commit = true) {
  const notification = {
    createMany: jest.fn().mockResolvedValue({ count: 1 }),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
  };
  const like = {
    createMany: jest.fn().mockResolvedValue({ count: 1 }),
    deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    count: jest.fn().mockResolvedValue(1),
  };
  const prisma = {
    like,
    post: { findUnique: jest.fn().mockResolvedValue({ authorId: 'bob' }) },
    notification,
    $transaction: jest.fn(async (write) => {
      const value = await write({ notification, like });
      if (!commit) throw new Error('rolled back');
      return value;
    }),
  };
  const sockets = { notifyUser: jest.fn() };
  const service = new NotificationsService(
    prisma as unknown as PrismaService,
    sockets as unknown as SocketGateway,
  );
  return { service, notification, sockets, prisma: prisma as unknown as PrismaService };
}

it('saves the notification with the mutation and signals only the recipient after commit', async () => {
  const { service, notification, sockets } = setup();
  notification.createMany.mockImplementation(() => {
    expect(sockets.notifyUser).not.toHaveBeenCalled();
    return Promise.resolve({ count: 1 });
  });
  await expect(
    service.withNotification(async () => ({ result: 'ok', notice })),
  ).resolves.toBe('ok');
  expect(notification.createMany).toHaveBeenCalledWith({ data: notice, skipDuplicates: true });
  expect(sockets.notifyUser.mock.calls).toEqual([['bob', '/friends']]);
});

it('uses the same notification key after an unlike and only signals on the first insertion', async () => {
  const { service, prisma, notification, sockets } = setup();
  const likes = new LikesService(prisma, service);
  notification.createMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

  await likes.like('alice', 'post-1');
  await likes.unlike('alice', 'post-1');
  await expect(likes.like('alice', 'post-1')).resolves.toEqual({ liked: true, likeCount: 1 });

  const insert = {
    data: expect.objectContaining({ recipientId: 'bob', actorId: 'alice', likedPostId: 'post-1' }),
    skipDuplicates: true,
  };
  expect(notification.createMany.mock.calls).toEqual([[insert], [insert]]);
  expect(sockets.notifyUser.mock.calls).toEqual([['bob', '/dashboard/posts/post-1']]);
});

it('does not deliver rolled-back actions or self notifications', async () => {
  const failed = setup(false);
  await expect(
    failed.service.withNotification(async () => ({ result: 1, notice })),
  ).rejects.toThrow('rolled back');
  expect(failed.sockets.notifyUser).not.toHaveBeenCalled();
  const own = setup();
  await own.service.withNotification(async () => ({
    result: 1,
    notice: { ...notice, recipientId: 'alice' },
  }));
  expect(own.notification.createMany).not.toHaveBeenCalled();
  expect(own.sockets.notifyUser).not.toHaveBeenCalled();
});

it('limits read updates to the signed-in recipient', async () => {
  const { service, notification } = setup();
  await service.markRead('bob', 'notice-1');
  expect(notification.updateMany).toHaveBeenCalledWith({
    where: { recipientId: 'bob', id: 'notice-1', read: false },
    data: { read: true },
  });
});
