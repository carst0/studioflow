import jwt from "jsonwebtoken";
import crypto from "crypto";
import { config } from "../config";

const JWT_SECRET = config.auth.jwtSecret;
const JWT_REFRESH_SECRET = config.auth.jwtRefreshSecret;
const JWT_EXPIRES_IN = config.auth.accessTokenExpiresIn;
const JWT_REFRESH_EXPIRES_IN = config.auth.refreshTokenExpiresIn;

export interface TokenPayload {
  userId: string;
  businessId: string;
  role: string;
}

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] });
}

export function signRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN as jwt.SignOptions["expiresIn"] });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_REFRESH_SECRET) as TokenPayload;
}

export function generateTokenId(): string {
  return crypto.randomBytes(32).toString("hex");
}

/** Parse "7d", "15m", etc. into milliseconds */
export function parseDuration(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) return 15 * 60 * 1000;
  const [, value, unit] = match;
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return parseInt(value) * (multipliers[unit] || 60 * 1000);
}
