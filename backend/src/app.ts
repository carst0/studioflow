import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import type { CorsOptions } from "cors";
import { errorHandler } from "./middleware/errorHandler";
import { requestContext } from "./middleware/requestContext";
import { config } from "./config";

import authRoutes from "./routes/auth";
import clientsRoutes from "./routes/clients";
import appointmentsRoutes from "./routes/appointments";
import servicesRoutes from "./routes/services";
import paymentsRoutes from "./routes/payments";
import reviewsRoutes from "./routes/reviews";
import membershipsRoutes from "./routes/memberships";
import workflowsRoutes from "./routes/workflows";
import businessRoutes from "./routes/business";
import telemetryRoutes from "./routes/telemetry";

const app = express();
app.disable("x-powered-by");

if (config.server.trustProxy) {
  app.set("trust proxy", 1);
}

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin || config.cors.allowedOrigins.length === 0) {
      callback(null, true);
      return;
    }

    if (config.cors.allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
};

const authRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.authMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: "rate_limited",
    message: "Too many authentication attempts, please try again later.",
  },
});

const apiRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: "rate_limited",
    message: "Too many requests, please slow down.",
  },
});

app.use(requestContext);
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: config.server.jsonBodyLimit }));
app.use(express.urlencoded({ extended: false, limit: config.server.jsonBodyLimit }));
app.use(apiRateLimiter);

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/v1/auth", authRateLimiter, authRoutes);
app.use("/api/v1/telemetry", telemetryRoutes);
app.use("/api/v1/clients", clientsRoutes);
app.use("/api/v1/appointments", appointmentsRoutes);
app.use("/api/v1/services", servicesRoutes);
app.use("/api/v1/payments", paymentsRoutes);
app.use("/api/v1/reviews", reviewsRoutes);
app.use("/api/v1/memberships", membershipsRoutes);
app.use("/api/v1/workflows", workflowsRoutes);
app.use("/api/v1/business", businessRoutes);

app.use(errorHandler);

export default app;
