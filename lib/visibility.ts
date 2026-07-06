import type { Prisma } from "@prisma/client";
import type { SessionUser } from "./auth";

// Görünürlük kuralları:
// - Büro Müdürü (ADMIN) yalnızca MT işaretli müvekkilleri ve onların dosyalarını görür.
// - Avukat, kendi oluşturduğu müvekkilleri ve sorumlusu olduğu dosyaları görür.

export function clientVisibleWhere(user: SessionUser): Prisma.ClientWhereInput {
  if (user.role === "ADMIN") return { mtFlag: true };
  return {
    OR: [
      { createdById: user.id },
      { cases: { some: { lawyerId: user.id } } },
    ],
  };
}

export function caseVisibleWhere(user: SessionUser): Prisma.CaseWhereInput {
  if (user.role === "ADMIN") return { client: { mtFlag: true } };
  return {
    OR: [
      { lawyerId: user.id },
      { client: { createdById: user.id } },
    ],
  };
}

export function eventVisibleWhere(user: SessionUser): Prisma.EventWhereInput {
  return { case: caseVisibleWhere(user) };
}

export function taskVisibleWhere(user: SessionUser): Prisma.TaskWhereInput {
  return {
    OR: [
      { assigneeId: user.id },
      { case: caseVisibleWhere(user) },
    ],
  };
}

export function canSeeCase(
  user: SessionUser,
  c: { lawyerId: string; client: { mtFlag: boolean; createdById: string | null } }
): boolean {
  if (user.role === "ADMIN") return c.client.mtFlag;
  return c.lawyerId === user.id || c.client.createdById === user.id;
}
