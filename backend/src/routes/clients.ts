import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ok, created, noContent } from "../lib/response";
import { NotFoundError } from "../lib/errors";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { config } from "../config";

const router = Router();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

function asyncHandler(fn: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

interface ClientRecord {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  avatarUrl: string | null;
  tags: string[];
  doNotDisturb: boolean;
  noSms: boolean;
  noEmail: boolean;
  notes: string;
  favoriteService: string | null;
  loyaltyPoints: number;
  totalSpent: number;
  visitCount: number;
  lastVisitAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function formatClient(client: ClientRecord) {
  return {
    id: client.id,
    firstName: client.firstName,
    lastName: client.lastName,
    phone: client.phone,
    email: client.email,
    avatarUrl: client.avatarUrl,
    tags: client.tags,
    contactPreferences: {
      doNotDisturb: client.doNotDisturb,
      noSms: client.noSms,
      noEmail: client.noEmail,
    },
    notes: client.notes,
    favoriteService: client.favoriteService,
    loyaltyPoints: client.loyaltyPoints,
    totalSpent: client.totalSpent,
    visitCount: client.visitCount,
    lastVisitAt: client.lastVisitAt,
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const contactPreferencesSchema = z
  .object({
    doNotDisturb: z.boolean().optional(),
    noSms: z.boolean().optional(),
    noEmail: z.boolean().optional(),
  })
  .optional();

const createClientSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional().default(""),
  email: z.string().email().optional().or(z.literal("")).default(""),
  avatarUrl: z.string().url().nullable().optional(),
  tags: z.array(z.string()).optional().default([]),
  contactPreferences: contactPreferencesSchema,
  notes: z.string().optional().default(""),
  favoriteService: z.string().nullable().optional(),
});

const updateClientSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  avatarUrl: z.string().url().nullable().optional(),
  tags: z.array(z.string()).optional(),
  contactPreferences: contactPreferencesSchema,
  notes: z.string().optional(),
  favoriteService: z.string().nullable().optional(),
  loyaltyPoints: z.number().int().min(0).optional(),
});

const listClientsQuerySchema = z.object({
  search: z.string().optional(),
  tag: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().optional().default(config.pagination.defaultPageSize),
});

const addTagSchema = z.object({
  tag: z.string().min(1, "Tag is required"),
});

const clientIdParamSchema = z.object({
  id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// All routes require auth
// ---------------------------------------------------------------------------

router.use(requireAuth);

// ---------------------------------------------------------------------------
// GET / — list clients
// ---------------------------------------------------------------------------

router.get(
  "/",
  validate(listClientsQuerySchema, "query"),
  asyncHandler(async (req: Request, res: Response) => {
    const { search, tag, page, pageSize } = req.query as unknown as {
      search?: string;
      tag?: string;
      page: number;
      pageSize: number;
    };

    const businessId = req.user!.businessId;
    const perPage = Math.min(pageSize, config.pagination.maxPageSize);
    const skip = (page - 1) * perPage;

    const where: Record<string, unknown> = { businessId };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
      ];
    }

    if (tag) {
      where.tags = { has: tag };
    }

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        orderBy: { lastName: "asc" },
        skip,
        take: perPage,
      }),
      prisma.client.count({ where }),
    ]);

    ok(res, clients.map(formatClient), {
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
    });
  }),
);

// ---------------------------------------------------------------------------
// GET /:id — get single client
// ---------------------------------------------------------------------------

router.get(
  "/:id",
  validate(clientIdParamSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const client = await prisma.client.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
    });

    if (!client) throw new NotFoundError("Client");

    ok(res, formatClient(client));
  }),
);

// ---------------------------------------------------------------------------
// POST / — create client
// ---------------------------------------------------------------------------

router.post(
  "/",
  validate(createClientSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { contactPreferences, ...rest } = req.body;

    const client = await prisma.client.create({
      data: {
        ...rest,
        businessId: req.user!.businessId,
        doNotDisturb: contactPreferences?.doNotDisturb ?? false,
        noSms: contactPreferences?.noSms ?? false,
        noEmail: contactPreferences?.noEmail ?? false,
      },
    });

    created(res, formatClient(client));
  }),
);

// ---------------------------------------------------------------------------
// PATCH /:id — update client
// ---------------------------------------------------------------------------

router.patch(
  "/:id",
  validate(clientIdParamSchema, "params"),
  validate(updateClientSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.client.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
    });
    if (!existing) throw new NotFoundError("Client");

    const { contactPreferences, ...rest } = req.body;

    const data: Record<string, unknown> = { ...rest };
    if (contactPreferences) {
      if (contactPreferences.doNotDisturb !== undefined) data.doNotDisturb = contactPreferences.doNotDisturb;
      if (contactPreferences.noSms !== undefined) data.noSms = contactPreferences.noSms;
      if (contactPreferences.noEmail !== undefined) data.noEmail = contactPreferences.noEmail;
    }

    const client = await prisma.client.update({
      where: { id: req.params.id },
      data,
    });

    ok(res, formatClient(client));
  }),
);

// ---------------------------------------------------------------------------
// DELETE /:id — delete client
// ---------------------------------------------------------------------------

router.delete(
  "/:id",
  validate(clientIdParamSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.client.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
    });
    if (!existing) throw new NotFoundError("Client");

    await prisma.client.delete({ where: { id: req.params.id } });

    noContent(res);
  }),
);

// ---------------------------------------------------------------------------
// POST /:id/tags — add tag
// ---------------------------------------------------------------------------

router.post(
  "/:id/tags",
  validate(clientIdParamSchema, "params"),
  validate(addTagSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.client.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
    });
    if (!existing) throw new NotFoundError("Client");

    const { tag } = req.body;

    const client = await prisma.client.update({
      where: { id: req.params.id },
      data: {
        tags: existing.tags.includes(tag) ? existing.tags : [...existing.tags, tag],
      },
    });

    ok(res, formatClient(client));
  }),
);

// ---------------------------------------------------------------------------
// DELETE /:id/tags/:tag — remove tag
// ---------------------------------------------------------------------------

router.delete(
  "/:id/tags/:tag",
  validate(clientIdParamSchema, "params"),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.client.findFirst({
      where: { id: req.params.id, businessId: req.user!.businessId },
    });
    if (!existing) throw new NotFoundError("Client");

    const client = await prisma.client.update({
      where: { id: req.params.id },
      data: {
        tags: existing.tags.filter((t) => t !== req.params.tag),
      },
    });

    ok(res, formatClient(client));
  }),
);

export default router;
