import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findSafeById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        twoFactorEnabled: true,
        createdAt: true,
        profile: { select: { name: true, lastName: true, imageUrl: true } },
      },
    });
  }
}
