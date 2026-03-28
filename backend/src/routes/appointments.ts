import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, created } from "../lib/response";
import { NotFoundError } from "../lib/errors";
import {
  requireAppointmentForBusiness,
  requireClientForBusiness,
  requireServiceForBusiness,
} from "../lib/tenant";
import { assertValidAppointmentTransition } from "../lib/appointmentStatus";
import { writeAuditLog } from "../lib/audit";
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

const listQuerySchema = z.object({
  date: z.string().optional(),
  clientId: z.string().optional(),
  status: z
    .enum(["pending", "confirmed", "in_progress", "completed", "cancelled", "no_show"])
    .optional(),
});

const createBodySchema = z.object({
  clientId: z.string().uuid(),
  serviceId: z.string().uuid(),
  startsAt: z.string().datetime(),
  durationMinutes: z.number().int().positive(),
  notes: z.string().max(1000).optional(),
  status: z
    .enum(["pending", "confirmed", "in_progress", "completed", "cancelled", "no_show"])
    .default("pending"),
});

const updateBodySchema = z.object({
  clientId: z.string().uuid().optional(),
  serviceId: z.string().uuid().optional(),
  startsAt: z.string().datetime().optional(),
  durationMinutes: z.number().int().positive().optional(),
  notes: z.string().max(1000).optional(),
  status: z
    .enum(["pending", "confirmed", "in_progress", "completed", "cancelled", "no_show"])
    .optional(),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

router.use(requireAuth);

// GET / — list appointments (calendar view, no pagination)
router.get(
  "/",
  validate(listQuerySchema, "query"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { date, clientId, status } = req.query as z.infer<typeof listQuerySchema>;

    const where: Record<string, unknown> = { businessId };

    if (date) {
      const dayStart = new Date(date);
      dayStart.setUTCHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
      where.startsAt = { gte: dayStart, lt: dayEnd };
    }

    if (clientId) where.clientId = clientId;
    if (status) where.status = status;

    const appointments = await prisma.appointment.findMany({
      where,
      include: { client: true, service: true },
      orderBy: { startsAt: "asc" },
    });

    ok(res, appointments);
  }),
);

// GET /:id — single appointment
router.get(
  "/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const appointment = await prisma.appointment.findFirst({
      where: { id: req.params.id, businessId },
      include: { client: true, service: true },
    });

    if (!appointment) throw new NotFoundError("Appointment");

    ok(res, appointment);
  }),
);

// POST / — create appointment
router.post(
  "/",
  validate(createBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { clientId, serviceId, startsAt, durationMinutes, notes, status } =
      req.body as z.infer<typeof createBodySchema>;

    await Promise.all([
      requireClientForBusiness(businessId, clientId),
      requireServiceForBusiness(businessId, serviceId),
    ]);

    const appointment = await prisma.appointment.create({
      data: {
        businessId,
        clientId,
        serviceId,
        startsAt: new Date(startsAt),
        durationMinutes,
        notes,
        status,
      },
      include: { client: true, service: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "appointments",
      action: "appointment.created",
      targetType: "appointment",
      targetId: appointment.id,
      summary: "Created appointment",
      metadata: {
        clientId,
        serviceId,
        status,
      },
    });

    created(res, appointment);
  }),
);

// PATCH /:id — update appointment
router.patch(
  "/:id",
  validate(idParamsSchema, "params"),
  validate(updateBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const body = req.body as z.infer<typeof updateBodySchema>;

    const existing = await requireAppointmentForBusiness(businessId, req.params.id);

    await Promise.all([
      body.clientId ? requireClientForBusiness(businessId, body.clientId) : Promise.resolve(),
      body.serviceId ? requireServiceForBusiness(businessId, body.serviceId) : Promise.resolve(),
    ]);

    if (body.status) {
      assertValidAppointmentTransition(existing.status, body.status);
    }

    const data: Record<string, unknown> = { ...body };
    if (body.startsAt) data.startsAt = new Date(body.startsAt);

    const appointment = await prisma.appointment.update({
      where: { id: req.params.id },
      data,
      include: { client: true, service: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "appointments",
      action: "appointment.updated",
      targetType: "appointment",
      targetId: appointment.id,
      summary: "Updated appointment",
      metadata: {
        previousStatus: existing.status,
        nextStatus: body.status ?? existing.status,
        clientId: body.clientId ?? existing.clientId,
        serviceId: body.serviceId ?? existing.serviceId,
      },
    });

    ok(res, appointment);
  }),
);

// POST /:id/cancel — set status to cancelled
router.post(
  "/:id/cancel",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const existing = await requireAppointmentForBusiness(businessId, req.params.id);
    assertValidAppointmentTransition(existing.status, "cancelled");

    const appointment = await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status: "cancelled" },
      include: { client: true, service: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "appointments",
      action: "appointment.cancelled",
      targetType: "appointment",
      targetId: appointment.id,
      summary: "Cancelled appointment",
      metadata: {
        previousStatus: existing.status,
      },
    });

    ok(res, appointment);
  }),
);

// POST /:id/confirm — set status to confirmed
router.post(
  "/:id/confirm",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const existing = await requireAppointmentForBusiness(businessId, req.params.id);
    assertValidAppointmentTransition(existing.status, "confirmed");

    const appointment = await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status: "confirmed" },
      include: { client: true, service: true },
    });

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "appointments",
      action: "appointment.confirmed",
      targetType: "appointment",
      targetId: appointment.id,
      summary: "Confirmed appointment",
      metadata: {
        previousStatus: existing.status,
      },
    });

    ok(res, appointment);
  }),
);

// POST /:id/complete — set status to completed + update client & service stats
router.post(
  "/:id/complete",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const existing = await requireAppointmentForBusiness(businessId, req.params.id);
    assertValidAppointmentTransition(existing.status, "completed");

    await Promise.all([
      requireClientForBusiness(businessId, existing.clientId),
      requireServiceForBusiness(businessId, existing.serviceId),
    ]);

    const [appointment] = await prisma.$transaction([
      prisma.appointment.update({
        where: { id: req.params.id },
        data: { status: "completed" },
        include: { client: true, service: true },
      }),
      prisma.client.update({
        where: { id: existing.clientId },
        data: {
          visitCount: { increment: 1 },
          lastVisitAt: new Date(),
        },
      }),
      prisma.service.update({
        where: { id: existing.serviceId },
        data: {
          bookingCount: { increment: 1 },
        },
      }),
    ]);

    await writeAuditLog({
      businessId,
      actorUserId: req.user!.userId,
      scope: "appointments",
      action: "appointment.completed",
      targetType: "appointment",
      targetId: appointment.id,
      summary: "Completed appointment",
      metadata: {
        previousStatus: existing.status,
        clientId: existing.clientId,
        serviceId: existing.serviceId,
      },
    });

    ok(res, appointment);
  }),
);

export default router;
