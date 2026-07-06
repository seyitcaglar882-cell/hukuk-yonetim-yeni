import { prisma } from "./prisma";

export async function logActivity(
  userId: string,
  action: string,
  entity: string,
  entityId?: string,
  adminVisible: boolean = true
) {
  await prisma.activity.create({
    data: { userId, action, entity, entityId, adminVisible },
  });
}
