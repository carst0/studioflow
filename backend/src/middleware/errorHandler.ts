import { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/errors";
import { logger } from "../lib/logger";

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  void next;

  if (err instanceof AppError) {
    logger.warn("request_failed", {
      requestId: req.requestId,
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      path: req.originalUrl,
      method: req.method,
      userId: req.user?.userId,
      businessId: req.user?.businessId,
      details: err.details,
    });

    const body: { code: string; message: string; details?: Record<string, string[]> } = {
      code: err.code,
      message: err.message,
    };
    if (err.details) body.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  logger.error("unhandled_error", {
    requestId: req.requestId,
    path: req.originalUrl,
    method: req.method,
    userId: req.user?.userId,
    businessId: req.user?.businessId,
    error: err,
  });

  res.status(500).json({
    code: "internal_error",
    message: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
}
