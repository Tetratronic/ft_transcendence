import { GlobalRole } from '@prisma/client';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../../prisma/prisma.service';
import { SocketGateway, type AuthenticatedSocket } from '../../websocket/websocket.gateway';
import type { AdminActor } from '../access/actor';
import { AdminUsersService } from './admin-users.service';

const adminActor: AdminActor = {
    sub: 'admin-1',
    username: 'admin',
    role: GlobalRole.ADMIN,
};

function setup(commit = true) {
    const user = {
        findUnique: jest.fn().mockResolvedValue({
            id: 'user-1',
            username: 'bob',
            role: GlobalRole.USER,
        }),
        update: jest.fn().mockImplementation(async ({ data }) => ({
            id: 'user-1',
            username: 'bob',
            role: GlobalRole.USER,
            bannedAt: data.bannedAt,
            banReason: data.banReason,
        })),
    };
    const refreshToken = {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    };
    const prisma = {
        user,
        refreshToken,
        $transaction: jest.fn(async (write) => {
            const result = await write({ user, refreshToken });
            if (!commit) throw new Error('rolled back');
            return result;
        }),
    };
    const sockets = {
        disconnectUser: jest.fn(),
    };
    const service = new AdminUsersService(
        prisma as unknown as PrismaService,
        sockets as unknown as SocketGateway,
    );

    return { service, user, refreshToken, sockets };
}

describe('AdminUsersService.setBan', () => {
    it('disconnects the banned user sockets only after the ban transaction commits', async () => {
        const { service, refreshToken, sockets } = setup();
        refreshToken.updateMany.mockImplementation(async () => {
            expect(sockets.disconnectUser).not.toHaveBeenCalled();
            return { count: 1 };
        });

        await service.setBan(adminActor, 'user-1', { banned: true, reason: 'spam' });

        expect(refreshToken.updateMany).toHaveBeenCalledWith({
            where: { userId: 'user-1', revokedAt: null },
            data: { revokedAt: expect.any(Date) },
        });
        expect(sockets.disconnectUser).toHaveBeenCalledTimes(1);
        expect(sockets.disconnectUser).toHaveBeenCalledWith('user-1');
    });

    it('does not disconnect sockets when unbanning or when the transaction fails', async () => {
        const unban = setup();
        await unban.service.setBan(adminActor, 'user-1', { banned: false });
        expect(unban.sockets.disconnectUser).not.toHaveBeenCalled();

        const failed = setup(false);
        await expect(
            failed.service.setBan(adminActor, 'user-1', { banned: true }),
        ).rejects.toThrow('rolled back');
        expect(failed.sockets.disconnectUser).not.toHaveBeenCalled();
    });
});

describe('SocketGateway.disconnectUser', () => {
    it('closes all tracked sockets and user room sockets', async () => {
        const gateway = new SocketGateway(
            {} as JwtService,
            {} as ConfigService,
            { friendship: { findMany: jest.fn().mockResolvedValue([]) } } as unknown as PrismaService,
        );
        const firstSocket = {
            id: 'socket-1',
            data: { userId: 'user-1' },
            join: jest.fn().mockResolvedValue(undefined),
            disconnect: jest.fn(),
        };
        const secondSocket = {
            id: 'socket-2',
            data: { userId: 'user-1' },
            join: jest.fn().mockResolvedValue(undefined),
            disconnect: jest.fn(),
        };
        const disconnectSockets = jest.fn();
        const server = {
            sockets: {
                sockets: new Map([
                    ['socket-1', firstSocket],
                    ['socket-2', secondSocket],
                ]),
            },
            in: jest.fn().mockReturnValue({ disconnectSockets }),
            to: jest.fn().mockReturnValue({ emit: jest.fn() }),
        };
        Object.assign(gateway, { server });

        await gateway.handleConnection(firstSocket as unknown as AuthenticatedSocket);
        await gateway.handleConnection(secondSocket as unknown as AuthenticatedSocket);

        gateway.disconnectUser('user-1');

        expect(firstSocket.disconnect).toHaveBeenCalledWith(true);
        expect(secondSocket.disconnect).toHaveBeenCalledWith(true);
        expect(server.in).toHaveBeenCalledWith('user:user-1');
        expect(disconnectSockets).toHaveBeenCalledWith(true);
    });
});
