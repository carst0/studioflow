import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { logger } from "./logger";

type AuditInput = {
  businessId: string;
  actorUserId?: string | null;
  scope: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
};

export async function writeAuditLog(input: AuditInput) {
  const auditLog = await prisma.auditLog.create({
    data: {
      businessId: input.businessId,
      actorUserId: input.actorUserId ?? null,
      scope: input.scope,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      summary: input.summary,
      metadata: input.metadata as Prisma.InputJsonValue | undefined,
    },
  });

  logger.info("audit_log_written", {
    businessId: input.businessId,
    actorUserId: input.actorUserId ?? null,
    scope: input.scope,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    auditLogId: auditLog.id,
  });

  return auditLog;
}
