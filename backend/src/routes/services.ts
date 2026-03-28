import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, created, noContent } from "../lib/response";
import { NotFoundError } from "../lib/errors";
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

const serviceCategoryEnum = z.enum(["Cuts", "Grooming", "Color", "Packages", "Styling"]);

const createBodySchema = z.object({
  name: z.string().min(1).max(100),
  category: serviceCategoryEnum,
  durationMinutes: z.number().int().positive(),
  price: z.number().int().nonnegative(),
  isActive: z.boolean().default(true),
});

const updateBodySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  category: serviceCategoryEnum.optional(),
  durationMinutes: z.number().int().positive().optional(),
  price: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

router.use(requireAuth);

// GET / — list all services for the business
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const services = await prisma.service.findMany({
      where: { businessId },
      orderBy: { name: "asc" },
    });

    ok(res, services);
  }),
);

// GET /:id — single service
router.get(
  "/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const service = await prisma.service.findFirst({
      where: { id: req.params.id, businessId },
    });

    if (!service) throw new NotFoundError("Service");

    ok(res, service);
  }),
);

// POST / — create service
router.post(
  "/",
  validate(createBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { name, category, durationMinutes, price, isActive } =
      req.body as z.infer<typeof createBodySchema>;

    const service = await prisma.service.create({
      data: {
        businessId,
        name,
        category,
        durationMinutes,
        price,
        isActive,
      },
    });

    created(res, service);
  }),
);

// PATCH /:id — update service
router.patch(
  "/:id",
  validate(idParamsSchema, "params"),
  validate(updateBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const body = req.body as z.infer<typeof updateBodySchema>;

    const existing = await prisma.service.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!existing) throw new NotFoundError("Service");

    const service = await prisma.service.update({
      where: { id: req.params.id },
      data: body,
    });

    ok(res, service);
  }),
);

// DELETE /:id — delete service
router.delete(
  "/:id",
  validate(idParamsSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;

    const existing = await prisma.service.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!existing) throw new NotFoundError("Service");

    await prisma.service.delete({ where: { id: req.params.id } });

    noContent(res);
  }),
);

export default router;
