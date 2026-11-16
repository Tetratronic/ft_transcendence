import { SetMetadata } from '@nestjs/common';
import type { GlobalRole } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (minimumRole: GlobalRole) =>
  SetMetadata(ROLES_KEY, minimumRole);
