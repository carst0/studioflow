import type { NextFunction, Request, Response } from "express";
import { ForbiddenError } from "../lib/errors";

type Role = "owner" | "admin" | "stylist" | "receptionist";

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const role = req.user?.role as Role | undefined;

    if (!role || !allowedRoles.includes(role)) {
      next(new ForbiddenError("You do not have permission to perform this action"));
      return;
    }

    next();
  };
}

export function canManageUser(actorRole: Role, targetRole: Role) {
  if (actorRole === "owner") {
    return true;
  }

  if (actorRole === "admin") {
    return targetRole !== "owner";
  }

  return false;
}
