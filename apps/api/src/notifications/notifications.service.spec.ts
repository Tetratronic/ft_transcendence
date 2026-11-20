import { NotificationsService } from './notifications.service';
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
    create: jest.fn(),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
  };
  const prisma = {
    notification,
    $transaction: jest.fn(async (write) => {
      const value = await write({ notification });
      if (!commit) throw new Error('rolled back');
      return value;
    }),
  };
  const sockets = { notifyUser: jest.fn() };
  const service = new NotificationsService(
    prisma as unknown as PrismaService,
    sockets as unknown as SocketGateway,
  );
  return { service, notification, sockets };
}

it('saves the notification with the mutation and signals only the recipient after commit', async () => {
  const { service, notification, sockets } = setup();
  notification.create.mockImplementation(() => {
    expect(sockets.notifyUser).not.toHaveBeenCalled();
  });
  await expect(
    service.withNotification(async () => ({ result: 'ok', notice })),
  ).resolves.toBe('ok');
  expect(notification.create).toHaveBeenCalledWith({ data: notice });
  expect(sockets.notifyUser.mock.calls).toEqual([['bob', '/friends']]);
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
  expect(own.notification.create).not.toHaveBeenCalled();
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
