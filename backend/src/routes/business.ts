import bcrypt from "bcryptjs";
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, created } from "../lib/response";
import { ConflictError, ForbiddenError, NotFoundError } from "../lib/errors";
import { writeAuditLog } from "../lib/audit";
import { requireClientForBusiness } from "../lib/tenant";
import { requireAuth } from "../middleware/auth";
import { canManageUser, requireRole } from "../middleware/rbac";
import { validate } from "../middleware/validate";

const router = Router();

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next);

const roleSchema = z.enum(["owner", "admin", "stylist", "receptionist"]);

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const hoursSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  isOpen: z.boolean(),
  openTime: z.string(),
  closeTime: z.string(),
});

const updateProfileBodySchema = z.object({
  name: z.string().min(1).max(255).optional(),
  ownerName: z.string().min(1).max(255).optional(),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional(),
  address: z.string().max(500).optional(),
  bookingUrl: z.string().url().optional(),
  stylistType: z.string().max(100).optional(),
  timezone: z.string().max(100).optional(),
  hours: z.array(hoursSchema).optional(),
});

const createTeamMemberSchema = z.object({
  email: z.string().email(),
  password: z.string().min(10, "Password must be at least 10 characters"),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  role: roleSchema,
});

const updateTeamMemberSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  role: roleSchema.optional(),
  isActive: z.boolean().optional(),
});

const teamMemberParamsSchema = z.object({
  userId: z.string().uuid(),
});

const securitySettingsSchema = z.object({
  securityContactEmail: z.string().email().optional(),
  ssoProvider: z.string().min(1).max(100).nullable().optional(),
  ssoEntryPoint: z.string().url().nullable().optional(),
  ssoIssuer: z.string().min(1).max(255).nullable().optional(),
  ssoAudience: z.string().min(1).max(255).nullable().optional(),
  allowedEmailDomains: z.array(z.string().min(1)).optional(),
  dataRetentionDays: z.number().int().min(30).max(3650).optional(),
  backupCadence: z.enum(["daily", "twice_daily", "hourly"]).optional(),
  backupRegion: z.string().min(1).max(100).optional(),
});

const clientParamsSchema = z.object({
  clientId: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mapBusinessProfile(
  business: Record<string, unknown> & { hours?: Record<string, unknown>[] },
) {
  return {
    id: business.id,
    name: business.name,
    ownerName: business.ownerName,
    phone: business.phone,
    email: business.email,
    address: business.address,
    bookingUrl: business.bookingUrl,
    stylistType: business.stylistType,
    timezone: business.timezone,
    securityContactEmail: business.securityContactEmail,
    ssoProvider: business.ssoProvider,
    ssoEntryPoint: business.ssoEntryPoint,
    ssoIssuer: business.ssoIssuer,
    ssoAudience: business.ssoAudience,
    allowedEmailDomains: business.allowedEmailDomains,
    dataRetentionDays: business.dataRetentionDays,
    backupCadence: business.backupCadence,
    backupRegion: business.backupRegion,
    hours: (business.hours ?? []).map((h: Record<string, unknown>) => ({
      dayOfWeek: h.dayOfWeek,
      isOpen: h.isOpen,
      openTime: h.openTime,
      closeTime: h.closeTime,
    })),
  };
}

function mapTeamMember(user: {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    profile: {
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
    },
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function getBusinessOrThrow(businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: { hours: { orderBy: { dayOfWeek: "asc" } } },
  });

  if (!business) {
    throw new NotFoundError("Business");
  }

  return business;
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

router.use(requireAuth);

// GET /profile — business profile with hours
router.get(
  "/profile",
  asyncHandler(async (req: Request, res: Response) => {
    const business = await getBusinessOrThrow(req.user!.businessId);
    ok(res, mapBusinessProfile(business));
  }),
);

// PATCH /profile — update business profile (with optional hours upsert)
router.patch(
  "/profile",
  requireRole("owner", "admin", "receptionist"),
  validate(updateProfileBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId, userId } = req.user!;
    const { hours, ...fields } = req.body as z.infer<typeof updateProfileBodySchema>;

    await getBusinessOrThrow(businessId);

    await prisma.$transaction(async (tx) => {
      if (Object.keys(fields).length > 0) {
        await tx.business.update({
          where: { id: businessId },
          data: fields,
        });
      }

      if (hours) {
        for (const h of hours) {
          await tx.businessHours.upsert({
            where: {
              businessId_dayOfWeek: {
                businessId,
                dayOfWeek: h.dayOfWeek,
              },
            },
            create: {
              businessId,
              dayOfWeek: h.dayOfWeek,
              isOpen: h.isOpen,
              openTime: h.openTime,
              closeTime: h.closeTime,
            },
            update: {
              isOpen: h.isOpen,
              openTime: h.openTime,
              closeTime: h.closeTime,
            },
          });
        }
      }
    });

    await writeAuditLog({
      businessId,
      actorUserId: userId,
      scope: "business",
      action: "business.profile_updated",
      targetType: "business",
      targetId: businessId,
      summary: "Updated business profile",
      metadata: {
        updatedFields: Object.keys(fields),
        hoursUpdated: Boolean(hours),
      },
    });

    const business = await getBusinessOrThrow(businessId);
    ok(res, mapBusinessProfile(business));
  }),
);

// GET /team — list team members
router.get(
  "/team",
  requireRole("owner", "admin"),
  asyncHandler(async (req: Request, res: Response) => {
    const users = await prisma.user.findMany({
      where: { businessId: req.user!.businessId },
      orderBy: [{ role: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
    });

    ok(res, users.map(mapTeamMember));
  }),
);

// POST /team — create a team member
router.post(
  "/team",
  requireRole("owner", "admin"),
  validate(createTeamMemberSchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const actorRole = req.user!.role as "owner" | "admin" | "stylist" | "receptionist";
    const { email, password, firstName, lastName, role } =
      req.body as z.infer<typeof createTeamMemberSchema>;

    if (!canManageUser(actorRole, role)) {
      throw new ForbiddenError("You do not have permission to create this role");
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictError("Email already in use");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        businessId: req.user!.businessId,
        email,
        passwordHash,
        role,
        firstName,
        lastName,
      },
    });

    await writeAuditLog({
      businessId: req.user!.businessId,
      actorUserId: req.user!.userId,
      scope: "business_admin",
      action: "business.team_member_created",
      targetType: "user",
      targetId: user.id,
      summary: "Created team member",
      metadata: { role: user.role, email: user.email },
    });

    created(res, mapTeamMember(user));
  }),
);

// PATCH /team/:userId — update a team member
router.patch(
  "/team/:userId",
  requireRole("owner", "admin"),
  validate(teamMemberParamsSchema, "params"),
  validate(updateTeamMemberSchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const actorRole = req.user!.role as "owner" | "admin" | "stylist" | "receptionist";
    const existing = await prisma.user.findFirst({
      where: { id: req.params.userId, businessId: req.user!.businessId },
    });

    if (!existing) {
      throw new NotFoundError("User");
    }

    if (!canManageUser(actorRole, existing.role)) {
      throw new ForbiddenError("You do not have permission to manage this account");
    }

    const body = req.body as z.infer<typeof updateTeamMemberSchema>;
    if (body.role && !canManageUser(actorRole, body.role)) {
      throw new ForbiddenError("You do not have permission to assign this role");
    }

    if (existing.role === "owner" && (body.role && body.role !== "owner")) {
      throw new ConflictError("Owner accounts cannot be demoted");
    }

    if (existing.role === "owner" && body.isActive === false) {
      throw new ConflictError("Owner accounts cannot be deactivated");
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: body,
    });

    await writeAuditLog({
      businessId: req.user!.businessId,
      actorUserId: req.user!.userId,
      scope: "business_admin",
      action: "business.team_member_updated",
      targetType: "user",
      targetId: updated.id,
      summary: "Updated team member",
      metadata: {
        previousRole: existing.role,
        nextRole: updated.role,
        previousIsActive: existing.isActive,
        nextIsActive: updated.isActive,
      },
    });

    ok(res, mapTeamMember(updated));
  }),
);

// GET /audit-logs — recent audit log entries
router.get(
  "/audit-logs",
  requireRole("owner", "admin"),
  asyncHandler(async (req: Request, res: Response) => {
    const auditLogs = await prisma.auditLog.findMany({
      where: { businessId: req.user!.businessId },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        actorUser: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    ok(res, auditLogs);
  }),
);

// GET /security — enterprise security settings
router.get(
  "/security",
  requireRole("owner", "admin"),
  asyncHandler(async (req: Request, res: Response) => {
    const business = await getBusinessOrThrow(req.user!.businessId);
    ok(res, mapBusinessProfile(business));
  }),
);

// PATCH /security — update retention / backup / SSO controls
router.patch(
  "/security",
  requireRole("owner", "admin"),
  validate(securitySettingsSchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof securitySettingsSchema>;
    const businessId = req.user!.businessId;

    if (body.ssoProvider && (!body.ssoEntryPoint || !body.ssoIssuer || !body.ssoAudience)) {
      throw new ConflictError("SSO configuration requires entry point, issuer, and audience");
    }

    await prisma.business.update({
      where: { id: businessId },
      data: body,
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "security",
      action: "business.security_updated",
      targetType: "business",
      targetId: businessId,
      summary: "Updated enterprise security settings",
      metadata: { updatedFields: Object.keys(body) },
    });

    const business = await getBusinessOrThrow(businessId);
    ok(res, mapBusinessProfile(business));
  }),
);

// GET /compliance/export — export business data bundle
router.get(
  "/compliance/export",
  requireRole("owner", "admin"),
  asyncHandler(async (req: Request, res: Response) => {
    const businessId = req.user!.businessId;

    const [
      business,
      users,
      clients,
      services,
      appointments,
      payments,
      reviews,
      membershipPlans,
      memberships,
      workflows,
      auditLogs,
    ] = await Promise.all([
      getBusinessOrThrow(businessId),
      prisma.user.findMany({ where: { businessId } }),
      prisma.client.findMany({ where: { businessId } }),
      prisma.service.findMany({ where: { businessId } }),
      prisma.appointment.findMany({ where: { businessId } }),
      prisma.payment.findMany({ where: { businessId } }),
      prisma.review.findMany({ where: { businessId } }),
      prisma.membershipPlan.findMany({ where: { businessId } }),
      prisma.membership.findMany({ where: { businessId } }),
      prisma.workflow.findMany({ where: { businessId }, include: { steps: true } }),
      prisma.auditLog.findMany({
        where: { businessId },
        orderBy: { createdAt: "desc" },
        take: 500,
      }),
    ]);

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "compliance",
      action: "business.data_exported",
      targetType: "business",
      targetId: businessId,
      summary: "Exported business data bundle",
      metadata: {
        clientCount: clients.length,
        appointmentCount: appointments.length,
        paymentCount: payments.length,
      },
    });

    ok(res, {
      exportedAt: new Date().toISOString(),
      business: mapBusinessProfile(business),
      users: users.map(mapTeamMember),
      clients,
      services,
      appointments,
      payments,
      reviews,
      membershipPlans,
      memberships,
      workflows,
      auditLogs,
    });
  }),
);

// DELETE /compliance/clients/:clientId — permanently delete a client's records
router.delete(
  "/compliance/clients/:clientId",
  requireRole("owner", "admin"),
  validate(clientParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const businessId = req.user!.businessId;
    const client = await requireClientForBusiness(businessId, req.params.clientId);

    await prisma.$transaction(async (tx) => {
      await tx.payment.deleteMany({
        where: { businessId, clientId: client.id },
      });
      await tx.review.deleteMany({
        where: { businessId, clientId: client.id },
      });
      await tx.membership.deleteMany({
        where: { businessId, clientId: client.id },
      });
      await tx.appointment.deleteMany({
        where: { businessId, clientId: client.id },
      });
      await tx.client.delete({
        where: { id: client.id },
      });
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "compliance",
      action: "client.data_deleted",
      targetType: "client",
      targetId: client.id,
      summary: "Deleted client data bundle",
      metadata: {
        reason: "manual_compliance_deletion",
      },
    });

    ok(res, { deleted: true, clientId: client.id });
  }),
);

export default router;
