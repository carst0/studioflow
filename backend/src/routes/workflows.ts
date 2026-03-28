import { Prisma } from "@prisma/client";
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, created } from "../lib/response";
import { NotFoundError } from "../lib/errors";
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

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const workflowStepSchema = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(["sms", "email", "push", "wait", "condition"]),
  config: z.record(z.unknown()),
  order: z.number().int().min(1),
});

const createWorkflowSchema = z.object({
  name: z.string().min(1).max(100),
  trigger: z.string().min(1).max(100),
  isEnabled: z.boolean().default(true),
  steps: z.array(workflowStepSchema).min(1),
});

const updateWorkflowSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  trigger: z.string().min(1).max(100).optional(),
  isEnabled: z.boolean().optional(),
  steps: z.array(workflowStepSchema).min(1).optional(),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatWorkflow(workflow: Record<string, unknown> & { steps?: Record<string, unknown>[] }) {
  const steps = (workflow.steps ?? [])
    .sort((a: Record<string, unknown>, b: Record<string, unknown>) => (a.order as number) - (b.order as number))
    .map((s: Record<string, unknown>) => ({
      id: s.id,
      type: s.type,
      config: s.config,
      order: s.order,
    }));

  return { ...workflow, steps };
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

router.use(requireAuth);

// POST / — create workflow
router.post(
  "/",
  validate(createWorkflowSchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId, userId } = req.user!;
    const body = req.body as z.infer<typeof createWorkflowSchema>;

    const workflow = await prisma.workflow.create({
      data: {
        businessId,
        name: body.name,
        trigger: body.trigger,
        isEnabled: body.isEnabled,
        steps: {
          create: body.steps.map((step) => ({
            type: step.type,
            config: step.config as Prisma.InputJsonValue,
            order: step.order,
          })),
        },
      },
      include: { steps: { orderBy: { order: "asc" } } },
    });

    await writeAuditLog({
      businessId,
      actorUserId: userId,
      scope: "workflows",
      action: "workflow.created",
      targetType: "workflow",
      targetId: workflow.id,
      summary: "Created workflow",
      metadata: {
        trigger: workflow.trigger,
        stepCount: workflow.steps.length,
      },
    });

    created(res, formatWorkflow(workflow));
  }),
);

// GET / — list workflows for the business
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const workflows = await prisma.workflow.findMany({
      where: { businessId },
      include: { steps: { orderBy: { order: "asc" } } },
      orderBy: { name: "asc" },
    });

    ok(res, workflows.map(formatWorkflow));
  }),
);

// GET /:id — single workflow with steps
router.get(
  "/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const workflow = await prisma.workflow.findFirst({
      where: { id: req.params.id, businessId },
      include: { steps: { orderBy: { order: "asc" } } },
    });

    if (!workflow) throw new NotFoundError("Workflow");

    ok(res, formatWorkflow(workflow));
  }),
);

// PATCH /:id — update workflow
router.patch(
  "/:id",
  validate(idParamsSchema, "params"),
  validate(updateWorkflowSchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId, userId } = req.user!;
    const body = req.body as z.infer<typeof updateWorkflowSchema>;

    const existing = await prisma.workflow.findFirst({
      where: { id: req.params.id, businessId },
      include: { steps: true },
    });
    if (!existing) throw new NotFoundError("Workflow");

    await prisma.$transaction(async (tx) => {
      await tx.workflow.update({
        where: { id: req.params.id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.trigger !== undefined ? { trigger: body.trigger } : {}),
          ...(body.isEnabled !== undefined ? { isEnabled: body.isEnabled } : {}),
        },
      });

      if (body.steps) {
        await tx.workflowStep.deleteMany({
          where: { workflowId: req.params.id },
        });

        await tx.workflowStep.createMany({
          data: body.steps.map((step) => ({
            workflowId: req.params.id,
            type: step.type,
            config: step.config as Prisma.InputJsonValue,
            order: step.order,
          })),
        });
      }
    });

    const workflow = await prisma.workflow.findUnique({
      where: { id: req.params.id },
      include: { steps: { orderBy: { order: "asc" } } },
    });

    await writeAuditLog({
      businessId,
      actorUserId: userId,
      scope: "workflows",
      action: "workflow.updated",
      targetType: "workflow",
      targetId: req.params.id,
      summary: "Updated workflow",
      metadata: {
        updatedFields: Object.keys(body),
        previousStepCount: existing.steps.length,
        nextStepCount: workflow?.steps.length ?? existing.steps.length,
      },
    });

    ok(res, formatWorkflow(workflow!));
  }),
);

export default router;
