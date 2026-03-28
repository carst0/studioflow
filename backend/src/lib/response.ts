import { Response } from "express";

interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export function ok<T>(res: Response, data: T, meta?: PaginationMeta) {
  const body: { data: T; meta?: PaginationMeta } = { data };
  if (meta) body.meta = meta;
  return res.json(body);
}

export function created<T>(res: Response, data: T) {
  return res.status(201).json({ data });
}

export function noContent(res: Response) {
  return res.status(204).send();
}
