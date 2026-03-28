import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok } from "../lib/response";
import { NotFoundError } from "../lib/errors";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next);

// --------------- Zod schemas ---------------

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

const idParamSchema = z.object({
  id: z.string().min(1),
});

const replyBodySchema = z.object({
  text: z.string().min(1),
});

// --------------- Router ---------------

const router = Router();
router.use(requireAuth);

const PER_PAGE = 20;

// GET / — list reviews for the business
router.get(
  "/",
  validate(listQuerySchema, "query"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { page } = req.query as unknown as z.infer<typeof listQuerySchema>;

    const where = { businessId };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PER_PAGE,
        take: PER_PAGE,
      }),
      prisma.review.count({ where }),
    ]);

    ok(res, reviews, {
      page,
      perPage: PER_PAGE,
      total,
      totalPages: Math.ceil(total / PER_PAGE),
    });
  }),
);

// POST /:id/reply — set reply text on a review
router.post(
  "/:id/reply",
  validate(idParamSchema, "params"),
  validate(replyBodySchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const { businessId } = req.user!;
    const { text } = req.body as z.infer<typeof replyBodySchema>;

    const review = await prisma.review.findFirst({
      where: { id: req.params.id, businessId },
    });
    if (!review) throw new NotFoundError("Review");

    const updated = await prisma.review.update({
      where: { id: review.id },
      data: { reply: text },
    });

    ok(res, updated);
  }),
);

export default router;
