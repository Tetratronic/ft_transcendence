import type { GlobalRole } from '@prisma/client';

export type AdminActor = {
  sub: string;
  username: string;
  role: GlobalRole;
};
