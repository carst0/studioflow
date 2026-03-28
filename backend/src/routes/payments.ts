import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, created } from "../lib/response";
import { NotFoundError, ConflictError } from "../lib/errors";
import { writeAuditLog } from "../lib/audit";
import { assertPaymentRefsForBusiness } from "../lib/tenant";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next);

// --------------- Zod schemas ---------------

const paymentMethod = z.enum(["card", "cash", "apple_pay", "google_pay", "ach"]);
const paymentStatus = z.enum(["pending", "paid", "refunded", "failed"]);

const listQuerySchema = z.object({
  clientId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
});

const createBodySchema = z.object({
  clientId: z.string().uuid(),
  serviceId: z.string().uuid(),
  amount: z.number().int().min(0),
  method: paymentMethod,
  appointmentId: z.string().uuid().optional(),
  tip: z.number().int().min(0).optional(),
  status: paymentStatus.optional(),
  paidAt: z.string().datetime({ offset: true }).optional(),
});

const idParamSchema = z.object({
  id: z.string().min(1),
});

// --------------- Router ---------------

const router = Router();
router.use(requireAuth);

const PER_PAGE = 20;

// GET / — list payments with optional filters
router.get(
  "/",
  validate(listQuerySchema, "query"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { clientId, from, to, page } = req.query as unknown as z.infer<typeof listQuerySchema>;

    const where: Record<string, unknown> = { businessId };
    if (clientId) where.clientId = clientId;
    if (from || to) {
      where.paidAt = {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      };
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PER_PAGE,
        take: PER_PAGE,
      }),
      prisma.payment.count({ where }),
    ]);

    ok(res, payments, {
      page,
      perPage: PER_PAGE,
      total,
      totalPages: Math.ceil(total / PER_PAGE),
    });
  }),
);

// GET /:id — single payment
router.get(
  "/:id",
  validate(idParamSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const payment = await prisma.payment.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!payment) throw new NotFoundError("Payment");

    ok(res, payment);
  }),
);

// POST / — create payment
router.post(
  "/",
  validate(createBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const body = req.body as z.infer<typeof createBodySchema>;

    await assertPaymentRefsForBusiness({
      businessId,
      clientId: body.clientId,
      serviceId: body.serviceId,
      appointmentId: body.appointmentId,
    });

    const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const payment = await prisma.payment.create({
      data: {
        businessId,
        invoiceNumber,
        clientId: body.clientId,
        serviceId: body.serviceId,
        amount: body.amount,
        method: body.method,
        appointmentId: body.appointmentId ?? null,
        tip: body.tip ?? 0,
        status: body.status ?? "pending",
        paidAt: body.paidAt ? new Date(body.paidAt) : null,
      },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "payments",
      action: "payment.created",
      targetType: "payment",
      targetId: payment.id,
      summary: "Recorded payment",
      metadata: {
        clientId: body.clientId,
        serviceId: body.serviceId,
        appointmentId: body.appointmentId ?? null,
        amount: body.amount,
        status: body.status ?? "pending",
      },
    });

    created(res, payment);
  }),
);

// POST /:id/refund — mark payment as refunded
router.post(
  "/:id/refund",
  validate(idParamSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const payment = await prisma.payment.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!payment) throw new NotFoundError("Payment");
    if (payment.status === "refunded") throw new ConflictError("Payment is already refunded");

    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "refunded" },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "payments",
      action: "payment.refunded",
      targetType: "payment",
      targetId: updated.id,
      summary: "Refunded payment",
      metadata: {
        previousStatus: payment.status,
        amount: payment.amount,
      },
    });

    ok(res, updated);
  }),
);

export default router;
