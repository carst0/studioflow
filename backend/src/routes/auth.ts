import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { config } from "../config";
import {
  signAccessToken,
  generateTokenId,
  parseDuration,
} from "../lib/jwt";
import { ok, created } from "../lib/response";
import {
  UnauthorizedError,
  ConflictError,
  NotFoundError,
} from "../lib/errors";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";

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

function formatUser(user: {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
  businessId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    businessId: user.businessId,
    profile: {
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
    },
  };
}

const REFRESH_EXPIRES_IN = config.auth.refreshTokenExpiresIn;

async function createRefreshTokenRecord(userId: string) {
  const token = generateTokenId();
  const expiresAt = new Date(Date.now() + parseDuration(REFRESH_EXPIRES_IN));
  await prisma.refreshToken.create({ data: { token, userId, expiresAt } });
  return token;
}

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
});

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  businessName: z.string().min(1, "Business name is required"),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

// ---------------------------------------------------------------------------
// POST /login
// ---------------------------------------------------------------------------

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedError("Invalid email or password");
    if (!user.isActive) throw new UnauthorizedError("This account has been deactivated");

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Invalid email or password");

    const payload = { userId: user.id, businessId: user.businessId, role: user.role };
    const token = signAccessToken(payload);
    const dbToken = await createRefreshTokenRecord(user.id);

    ok(res, {
      token,
      refreshToken: dbToken,
      user: formatUser(user),
    });
  }),
);

// ---------------------------------------------------------------------------
// POST /signup
// ---------------------------------------------------------------------------

router.post(
  "/signup",
  validate(signupSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password, firstName, lastName, businessName } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictError("Email already in use");

    const passwordHash = await bcrypt.hash(password, 12);

    const defaultHours = Array.from({ length: 7 }, (_, i) => ({
      dayOfWeek: i,
      isOpen: i !== 0, // Sunday (0) closed, Mon-Sat open
      openTime: "09:00",
      closeTime: "18:00",
    }));

    const result = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          name: businessName,
          ownerName: `${firstName} ${lastName}`,
          hours: { create: defaultHours },
        },
      });

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          role: "owner",
          businessId: business.id,
        },
      });

      const refreshDbToken = generateTokenId();
      const expiresAt = new Date(Date.now() + parseDuration(REFRESH_EXPIRES_IN));
      await tx.refreshToken.create({
        data: { token: refreshDbToken, userId: user.id, expiresAt },
      });

      return { user, refreshDbToken };
    });

    const payload = {
      userId: result.user.id,
      businessId: result.user.businessId,
      role: result.user.role,
    };
    const token = signAccessToken(payload);

    created(res, {
      token,
      refreshToken: result.refreshDbToken,
      user: formatUser(result.user),
    });
  }),
);

// ---------------------------------------------------------------------------
// POST /logout
// ---------------------------------------------------------------------------

router.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body ?? {};

    if (refreshToken) {
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken, userId: req.user!.userId },
      });
    } else {
      await prisma.refreshToken.deleteMany({
        where: { userId: req.user!.userId },
      });
    }

    ok(res, { message: "Logged out" });
  }),
);

// ---------------------------------------------------------------------------
// POST /refresh
// ---------------------------------------------------------------------------

router.post(
  "/refresh",
  validate(refreshSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    const stored = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      if (stored) await prisma.refreshToken.delete({ where: { id: stored.id } });
      throw new UnauthorizedError("Invalid or expired refresh token");
    }

    const user = stored.user;
    const payload = { userId: user.id, businessId: user.businessId, role: user.role };

    const [newAccessToken, newDbToken] = await prisma.$transaction(async (tx) => {
      await tx.refreshToken.delete({ where: { id: stored.id } });

      const dbToken = generateTokenId();
      const expiresAt = new Date(Date.now() + parseDuration(REFRESH_EXPIRES_IN));
      await tx.refreshToken.create({
        data: { token: dbToken, userId: user.id, expiresAt },
      });

      return [signAccessToken(payload), dbToken] as const;
    });

    ok(res, {
      token: newAccessToken,
      refreshToken: newDbToken,
      user: formatUser(user),
    });
  }),
);

// ---------------------------------------------------------------------------
// GET /me
// ---------------------------------------------------------------------------

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) throw new NotFoundError("User");

    ok(res, formatUser(user));
  }),
);

export default router;
