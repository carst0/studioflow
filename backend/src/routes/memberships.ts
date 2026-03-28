import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, created } from "../lib/response";
import { NotFoundError, ConflictError } from "../lib/errors";
import { writeAuditLog } from "../lib/audit";
import { requireClientForBusiness, requireMembershipPlanForBusiness } from "../lib/tenant";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";

const router = Router();

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next);

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const membershipStatusEnum = z.enum(["active", "paused", "cancelled"]);

const listQuerySchema = z.object({
  planId: z.string().uuid().optional(),
  status: membershipStatusEnum.optional(),
});

const subscribeBodySchema = z.object({
  clientId: z.string().uuid(),
  planId: z.string().uuid(),
});

const planBodySchema = z.object({
  name: z.string().min(1).max(100),
  price: z.number().int().min(0),
  perks: z.array(z.string().min(1)).default([]),
  isActive: z.boolean().default(true),
});

const updatePlanBodySchema = planBodySchema.partial();

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

router.use(requireAuth);

// GET /plans — list membership plans for the business
router.get(
  "/plans",
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const plans = await prisma.membershipPlan.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });

    ok(res, plans);
  }),
);

// POST /plans — create a membership plan
router.post(
  "/plans",
  validate(planBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId, userId } = req.user!;
    const body = req.body as z.infer<typeof planBodySchema>;

    const plan = await prisma.membershipPlan.create({
      data: {
        businessId,
        name: body.name,
        price: body.price,
        perks: body.perks,
        isActive: body.isActive,
      },
    });

    await writeAuditLog({
      businessId,
      actorUserId: userId,
      scope: "memberships",
      action: "membership_plan.created",
      targetType: "membership_plan",
      targetId: plan.id,
      summary: "Created membership plan",
      metadata: {
        name: plan.name,
        price: plan.price,
        isActive: plan.isActive,
      },
    });

    created(res, plan);
  }),
);

// PATCH /plans/:id — update a membership plan
router.patch(
  "/plans/:id",
  validate(idParamsSchema, "params"),
  validate(updatePlanBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId, userId } = req.user!;
    const body = req.body as z.infer<typeof updatePlanBodySchema>;
    const existing = await requireMembershipPlanForBusiness(businessId, req.params.id);

    const plan = await prisma.membershipPlan.update({
      where: { id: existing.id },
      data: body,
    });

    await writeAuditLog({
      businessId,
      actorUserId: userId,
      scope: "memberships",
      action: "membership_plan.updated",
      targetType: "membership_plan",
      targetId: plan.id,
      summary: "Updated membership plan",
      metadata: {
        updatedFields: Object.keys(body),
      },
    });

    ok(res, plan);
  }),
);

// GET / — list memberships with optional filters
router.get(
  "/",
  validate(listQuerySchema, "query"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { planId, status } = req.query as z.infer<typeof listQuerySchema>;

    const where: Record<string, unknown> = { businessId };
    if (planId) where.planId = planId;
    if (status) where.status = status;

    const memberships = await prisma.membership.findMany({
      where,
      include: { client: true, plan: true },
      orderBy: { startedAt: "desc" },
    });

    ok(res, memberships);
  }),
);

// POST / — subscribe a client to a plan
router.post(
  "/",
  validate(subscribeBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { clientId, planId } = req.body as z.infer<typeof subscribeBodySchema>;

    const plan = await requireMembershipPlanForBusiness(businessId, planId);
    if (!plan.isActive) {
      throw new ConflictError("Membership plan is not active");
    }

    await requireClientForBusiness(businessId, clientId);

    const now = new Date();
    const nextBilling = new Date(now);
    nextBilling.setDate(nextBilling.getDate() + 30);

    const membership = await prisma.membership.create({
      data: {
        businessId,
        clientId,
        planId,
        status: "active",
        startedAt: now,
        nextBillingAt: nextBilling,
      },
      include: { client: true, plan: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "memberships",
      action: "membership.created",
      targetType: "membership",
      targetId: membership.id,
      summary: "Subscribed client to membership",
      metadata: { clientId, planId },
    });

    created(res, membership);
  }),
);

// POST /:id/pause — pause a membership
router.post(
  "/:id/pause",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const existing = await prisma.membership.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!existing) throw new NotFoundError("Membership");

    const membership = await prisma.membership.update({
      where: { id: req.params.id },
      data: { status: "paused", nextBillingAt: null },
      include: { client: true, plan: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "memberships",
      action: "membership.paused",
      targetType: "membership",
      targetId: membership.id,
      summary: "Paused membership",
      metadata: { previousStatus: existing.status },
    });

    ok(res, membership);
  }),
);

// POST /:id/resume — resume a paused membership
router.post(
  "/:id/resume",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const existing = await prisma.membership.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!existing) throw new NotFoundError("Membership");

    const nextBilling = new Date();
    nextBilling.setDate(nextBilling.getDate() + 30);

    const membership = await prisma.membership.update({
      where: { id: req.params.id },
      data: { status: "active", nextBillingAt: nextBilling },
      include: { client: true, plan: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "memberships",
      action: "membership.resumed",
      targetType: "membership",
      targetId: membership.id,
      summary: "Resumed membership",
      metadata: { previousStatus: existing.status },
    });

    ok(res, membership);
  }),
);

// POST /:id/cancel — cancel a membership
router.post(
  "/:id/cancel",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const existing = await prisma.membership.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!existing) throw new NotFoundError("Membership");

    const membership = await prisma.membership.update({
      where: { id: req.params.id },
      data: { status: "cancelled", nextBillingAt: null },
      include: { client: true, plan: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "memberships",
      action: "membership.cancelled",
      targetType: "membership",
      targetId: membership.id,
      summary: "Cancelled membership",
      metadata: { previousStatus: existing.status },
    });

    ok(res, membership);
  }),
);

export default router;
