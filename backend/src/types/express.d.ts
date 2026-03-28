export {};

declare global {
  namespace Express {
    interface Request {
      user?: import("../lib/jwt").TokenPayload;
      requestId?: string;
    }
  }
}
