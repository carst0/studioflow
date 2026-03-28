import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { ok } from "../lib/response";
import { logger } from "../lib/logger";
import { validate } from "../middleware/validate";

const router = Router();

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next);

const mobileErrorSchema = z.object({
  name: z.string().min(1),
  message: z.string().min(1),
  stack: z.string().optional(),
  fatal: z.boolean().default(false),
  componentStack: z.string().optional(),
  tags: z.record(z.string()).optional(),
  extra: z.record(z.unknown()).optional(),
});

const mobileEventSchema = z.object({
  name: z.string().min(1),
  screen: z.string().optional(),
  category: z.string().optional(),
  properties: z.record(z.unknown()).optional(),
});

router.post(
  "/mobile-errors",
  validate(mobileErrorSchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const payload = req.body as z.infer<typeof mobileErrorSchema>;

    logger.error("mobile_client_error", {
      requestId: req.requestId,
      source: "mobile-app",
      ...payload,
    });

    ok(res, { accepted: true });
  }),
);

router.post(
  "/mobile-events",
  validate(mobileEventSchema, "body"),
  asyncHandler(async (req: Request, res: Response) => {
    const payload = req.body as z.infer<typeof mobileEventSchema>;

    logger.info("mobile_client_event", {
      requestId: req.requestId,
      source: "mobile-app",
      ...payload,
    });

    ok(res, { accepted: true });
  }),
);

export default router;
