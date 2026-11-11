import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GlobalRole, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const safeUserSelect = {
  id: true,
  email: true,
  username: true,
  role: true,
  twoFactorEnabled: true,
  createdAt: true,
  profile: { select: { name: true, lastName: true, imageUrl: true } },
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findSafeById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: safeUserSelect,
    });
  }

  async updateRole(id: string, role: GlobalRole, actorId: string) {
    if (id === actorId && role !== GlobalRole.SUPERADMIN) {
      throw new ForbiddenException('You cannot demote yourself');
    }

    try {
      return await this.prisma.user.update({
        where: { id },
        data: { role },
        select: safeUserSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('User not found');
      }
      throw error;
    }
  }
}
