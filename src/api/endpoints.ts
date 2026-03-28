import { api } from "./client";
import type {
  ApiResponse,
  Client,
  Appointment,
  Service,
  Payment,
  Review,
  MembershipPlan,
  Membership,
  Workflow,
  WorkflowStep,
  BusinessProfile,
  BusinessTeamMember,
  AuditLogEntry,
  ComplianceExportBundle,
  ID,
} from "@/types";

// ─── Clients ───────────────────────────────────────────────

export const clientsApi = {
  list: (params?: { search?: string; tag?: string; page?: number; pageSize?: number }) =>
    api.get<ApiResponse<Client[]>>("/clients", params),

  get: (id: ID) =>
    api.get<ApiResponse<Client>>(`/clients/${id}`),

  create: (data: Partial<Client>) =>
    api.post<ApiResponse<Client>>("/clients", data as Record<string, unknown>),

  update: (id: ID, data: Partial<Client>) =>
    api.patch<ApiResponse<Client>>(`/clients/${id}`, data as Record<string, unknown>),

  delete: (id: ID) =>
    api.delete<void>(`/clients/${id}`),

  addTag: (id: ID, tag: string) =>
    api.post<ApiResponse<Client>>(`/clients/${id}/tags`, { tag }),

  removeTag: (id: ID, tag: string) =>
    api.delete<ApiResponse<Client>>(`/clients/${id}/tags/${encodeURIComponent(tag)}`),
};

// ─── Appointments ──────────────────────────────────────────

export const appointmentsApi = {
  list: (params?: { date?: string; clientId?: ID; status?: string }) =>
    api.get<ApiResponse<Appointment[]>>("/appointments", params),

  get: (id: ID) =>
    api.get<ApiResponse<Appointment>>(`/appointments/${id}`),

  create: (data: Partial<Appointment>) =>
    api.post<ApiResponse<Appointment>>("/appointments", data as Record<string, unknown>),

  update: (id: ID, data: Partial<Appointment>) =>
    api.patch<ApiResponse<Appointment>>(`/appointments/${id}`, data as Record<string, unknown>),

  cancel: (id: ID) =>
    api.post<ApiResponse<Appointment>>(`/appointments/${id}/cancel`),

  confirm: (id: ID) =>
    api.post<ApiResponse<Appointment>>(`/appointments/${id}/confirm`),

  complete: (id: ID) =>
    api.post<ApiResponse<Appointment>>(`/appointments/${id}/complete`),
};

// ─── Services ──────────────────────────────────────────────

export const servicesApi = {
  list: () =>
    api.get<ApiResponse<Service[]>>("/services"),

  get: (id: ID) =>
    api.get<ApiResponse<Service>>(`/services/${id}`),

  create: (data: Partial<Service>) =>
    api.post<ApiResponse<Service>>("/services", data as Record<string, unknown>),

  update: (id: ID, data: Partial<Service>) =>
    api.patch<ApiResponse<Service>>(`/services/${id}`, data as Record<string, unknown>),

  delete: (id: ID) =>
    api.delete<void>(`/services/${id}`),
};

// ─── Payments ──────────────────────────────────────────────

export const paymentsApi = {
  list: (params?: { clientId?: ID; from?: string; to?: string; page?: number }) =>
    api.get<ApiResponse<Payment[]>>("/payments", params),

  get: (id: ID) =>
    api.get<ApiResponse<Payment>>(`/payments/${id}`),

  create: (data: Partial<Payment>) =>
    api.post<ApiResponse<Payment>>("/payments", data as Record<string, unknown>),

  refund: (id: ID) =>
    api.post<ApiResponse<Payment>>(`/payments/${id}/refund`),
};

// ─── Reviews ───────────────────────────────────────────────

export const reviewsApi = {
  list: (params?: { page?: number }) =>
    api.get<ApiResponse<Review[]>>("/reviews", params),

  reply: (id: ID, replyText: string) =>
    api.post<ApiResponse<Review>>(`/reviews/${id}/reply`, { text: replyText }),
};

// ─── Memberships ───────────────────────────────────────────

export const membershipsApi = {
  plans: () =>
    api.get<ApiResponse<MembershipPlan[]>>("/memberships/plans"),

  createPlan: (data: Partial<MembershipPlan>) =>
    api.post<ApiResponse<MembershipPlan>>("/memberships/plans", data as Record<string, unknown>),

  updatePlan: (id: ID, data: Partial<MembershipPlan>) =>
    api.patch<ApiResponse<MembershipPlan>>(`/memberships/plans/${id}`, data as Record<string, unknown>),

  members: (params?: { planId?: ID; status?: string }) =>
    api.get<ApiResponse<Membership[]>>("/memberships", params),

  subscribe: (clientId: ID, planId: ID) =>
    api.post<ApiResponse<Membership>>("/memberships", { clientId, planId }),

  pause: (id: ID) =>
    api.post<ApiResponse<Membership>>(`/memberships/${id}/pause`),

  resume: (id: ID) =>
    api.post<ApiResponse<Membership>>(`/memberships/${id}/resume`),

  cancel: (id: ID) =>
    api.post<ApiResponse<Membership>>(`/memberships/${id}/cancel`),
};

// ─── Workflows ─────────────────────────────────────────────

export const workflowsApi = {
  list: () =>
    api.get<ApiResponse<Workflow[]>>("/workflows"),

  create: (data: {
    name: string;
    trigger: string;
    isEnabled: boolean;
    steps: Array<Pick<WorkflowStep, "type" | "order"> & { config: Record<string, unknown> }>;
  }) =>
    api.post<ApiResponse<Workflow>>("/workflows", data as Record<string, unknown>),

  get: (id: ID) =>
    api.get<ApiResponse<Workflow>>(`/workflows/${id}`),

  update: (
    id: ID,
    data: Partial<{
      name: string;
      trigger: string;
      isEnabled: boolean;
      steps: Array<Pick<WorkflowStep, "type" | "order"> & { config: Record<string, unknown> }>;
    }>
  ) =>
    api.patch<ApiResponse<Workflow>>(`/workflows/${id}`, data as Record<string, unknown>),

  toggle: (id: ID, enabled: boolean) =>
    api.patch<ApiResponse<Workflow>>(`/workflows/${id}`, { isEnabled: enabled }),
};

// ─── Business Profile ──────────────────────────────────────

export const businessApi = {
  getProfile: () =>
    api.get<ApiResponse<BusinessProfile>>("/business/profile"),

  updateProfile: (data: Partial<BusinessProfile>) =>
    api.patch<ApiResponse<BusinessProfile>>("/business/profile", data as Record<string, unknown>),

  getTeam: () =>
    api.get<ApiResponse<BusinessTeamMember[]>>("/business/team"),

  createTeamMember: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: BusinessTeamMember["role"];
  }) => api.post<ApiResponse<BusinessTeamMember>>("/business/team", data),

  updateTeamMember: (
    userId: ID,
    data: Partial<Pick<BusinessTeamMember, "role" | "isActive">> & {
      firstName?: string;
      lastName?: string;
    }
  ) => api.patch<ApiResponse<BusinessTeamMember>>(`/business/team/${userId}`, data as Record<string, unknown>),

  getAuditLogs: () =>
    api.get<ApiResponse<AuditLogEntry[]>>("/business/audit-logs"),

  getSecurity: () =>
    api.get<ApiResponse<BusinessProfile>>("/business/security"),

  updateSecurity: (data: Partial<BusinessProfile>) =>
    api.patch<ApiResponse<BusinessProfile>>("/business/security", data as Record<string, unknown>),

  exportComplianceBundle: () =>
    api.get<ApiResponse<ComplianceExportBundle>>("/business/compliance/export"),

  deleteClientData: (clientId: ID) =>
    api.delete<ApiResponse<{ deleted: boolean; clientId: ID }>>(
      `/business/compliance/clients/${clientId}`
    ),
};

// ─── Auth ──────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    api.post<ApiResponse<{ token: string; refreshToken: string; user: import("@/types").User }>>(
      "/auth/login",
      { email, password }
    ),

  signup: (data: { email: string; password: string; firstName: string; lastName: string; businessName: string }) =>
    api.post<ApiResponse<{ token: string; refreshToken: string; user: import("@/types").User }>>(
      "/auth/signup",
      data
    ),

  logout: () =>
    api.post<void>("/auth/logout"),

  me: () =>
    api.get<ApiResponse<import("@/types").User>>("/auth/me"),
};
