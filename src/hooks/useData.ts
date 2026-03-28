import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  clientsApi,
  appointmentsApi,
  servicesApi,
  paymentsApi,
  reviewsApi,
  membershipsApi,
  workflowsApi,
  businessApi,
  authApi,
} from "@/api";
import type {
  Client,
  Appointment,
  ClientTag,
  ID,
  Service,
  Payment,
  BusinessProfile,
} from "@/types";

// ─── Query Keys ────────────────────────────────────────────

export const queryKeys = {
  clients: {
    all: ["clients"] as const,
    list: (params?: { search?: string; tag?: string }) =>
      ["clients", "list", params] as const,
    detail: (id: ID) => ["clients", "detail", id] as const,
  },
  appointments: {
    all: ["appointments"] as const,
    list: (params?: Record<string, unknown>) => ["appointments", "list", params] as const,
    byDate: (date: string) => ["appointments", "date", date] as const,
    detail: (id: ID) => ["appointments", "detail", id] as const,
  },
  services: {
    all: ["services"] as const,
  },
  payments: {
    all: ["payments"] as const,
    list: (params?: Record<string, unknown>) =>
      ["payments", "list", params] as const,
  },
  reviews: {
    all: ["reviews"] as const,
  },
  memberships: {
    plans: ["memberships", "plans"] as const,
    members: (params?: Record<string, unknown>) =>
      ["memberships", "members", params] as const,
  },
  workflows: {
    all: ["workflows"] as const,
  },
  business: {
    profile: ["business", "profile"] as const,
    team: ["business", "team"] as const,
    security: ["business", "security"] as const,
    auditLogs: ["business", "auditLogs"] as const,
  },
};

// ─── Clients ───────────────────────────────────────────────

export function useClients(params?: { search?: string; tag?: string; pageSize?: number }) {
  return useQuery({
    queryKey: queryKeys.clients.list(params),
    queryFn: () => clientsApi.list(params),
    select: (res) => res.data,
  });
}

export function useClientsPage(params?: { search?: string; tag?: string; page?: number; pageSize?: number }) {
  return useQuery({
    queryKey: queryKeys.clients.list(params),
    queryFn: () => clientsApi.list(params),
  });
}

export function useClient(id: ID) {
  return useQuery({
    queryKey: queryKeys.clients.detail(id),
    queryFn: () => clientsApi.get(id),
    select: (res) => res.data,
    enabled: !!id,
  });
}

export function useAddClientTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clientId, tag }: { clientId: ID; tag: ClientTag }) =>
      clientsApi.addTag(clientId, tag),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.clients.all });
    },
  });
}

export function useRemoveClientTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clientId, tag }: { clientId: ID; tag: string }) =>
      clientsApi.removeTag(clientId, tag),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.clients.all });
    },
  });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Client>) => clientsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.clients.all });
    },
  });
}

export function useUpdateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: ID; data: Partial<Client> }) =>
      clientsApi.update(id, data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.clients.detail(vars.id) });
      qc.invalidateQueries({ queryKey: queryKeys.clients.all });
    },
  });
}

export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => clientsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.clients.all });
    },
  });
}

// ─── Appointments ──────────────────────────────────────────

export function useAppointments(params?: string | { date?: string; clientId?: ID; status?: string }) {
  const normalizedParams =
    typeof params === "string"
      ? { date: params }
      : params;

  const isEnabled =
    params === undefined
      ? true
      : typeof params === "string"
        ? Boolean(params)
        : Object.values(normalizedParams ?? {}).some(Boolean);

  return useQuery({
    queryKey:
      typeof params === "string"
        ? queryKeys.appointments.byDate(params || "")
        : queryKeys.appointments.list(normalizedParams),
    queryFn: () => appointmentsApi.list(normalizedParams),
    select: (res) => res.data,
    enabled: isEnabled,
  });
}

export function useAppointment(id: ID) {
  return useQuery({
    queryKey: queryKeys.appointments.detail(id),
    queryFn: () => appointmentsApi.get(id),
    select: (res) => res.data,
    enabled: !!id,
  });
}

export function useCreateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Appointment>) => appointmentsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
    },
  });
}

export function useConfirmAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => appointmentsApi.confirm(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
    },
  });
}

export function useCancelAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => appointmentsApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
    },
  });
}

export function useCompleteAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => appointmentsApi.complete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
    },
  });
}

export function useUpdateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: ID; data: Partial<Appointment> }) =>
      appointmentsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.appointments.all });
    },
  });
}

// ─── Services ──────────────────────────────────────────────

export function useServices() {
  return useQuery({
    queryKey: queryKeys.services.all,
    queryFn: () => servicesApi.list(),
    select: (res) => res.data,
  });
}

export function useCreateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Service>) => servicesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}

export function useUpdateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: ID; data: Partial<Service> }) =>
      servicesApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}

export function useDeleteService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => servicesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}

// ─── Payments ──────────────────────────────────────────────

export function usePayments(params?: { clientId?: ID; from?: string; to?: string }) {
  return useQuery({
    queryKey: queryKeys.payments.list(params),
    queryFn: () => paymentsApi.list(params),
    select: (res) => res.data,
  });
}

export function usePayment(id: ID) {
  return useQuery({
    queryKey: ["payments", "detail", id],
    queryFn: () => paymentsApi.get(id),
    select: (res) => res.data,
    enabled: !!id,
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Payment>) => paymentsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
    },
  });
}

export function useRefundPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => paymentsApi.refund(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
    },
  });
}

// ─── Reviews ───────────────────────────────────────────────

export function useReviews() {
  return useQuery({
    queryKey: queryKeys.reviews.all,
    queryFn: () => reviewsApi.list(),
    select: (res) => res.data,
  });
}

export function useReplyReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, text }: { id: ID; text: string }) => reviewsApi.reply(id, text),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.reviews.all });
    },
  });
}

// ─── Memberships ───────────────────────────────────────────

export function useMembershipPlans() {
  return useQuery({
    queryKey: queryKeys.memberships.plans,
    queryFn: () => membershipsApi.plans(),
    select: (res) => res.data,
  });
}

export function useCreateMembershipPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; price: number; perks: string[]; isActive: boolean }) =>
      membershipsApi.createPlan(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.memberships.plans });
    },
  });
}

export function useUpdateMembershipPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: ID; data: { name?: string; price?: number; perks?: string[]; isActive?: boolean } }) =>
      membershipsApi.updatePlan(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.memberships.plans });
      qc.invalidateQueries({ queryKey: queryKeys.memberships.members() });
    },
  });
}

export function useMemberships(params?: { planId?: ID; status?: string }) {
  return useQuery({
    queryKey: queryKeys.memberships.members(params),
    queryFn: () => membershipsApi.members(params),
    select: (res) => res.data,
  });
}

export function useSubscribeMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clientId, planId }: { clientId: ID; planId: ID }) =>
      membershipsApi.subscribe(clientId, planId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.memberships.members() });
    },
  });
}

export function usePauseMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => membershipsApi.pause(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.memberships.members() });
    },
  });
}

export function useResumeMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => membershipsApi.resume(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.memberships.members() });
    },
  });
}

export function useCancelMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: ID) => membershipsApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.memberships.members() });
    },
  });
}

// ─── Workflows ─────────────────────────────────────────────

export function useWorkflows() {
  return useQuery({
    queryKey: queryKeys.workflows.all,
    queryFn: () => workflowsApi.list(),
    select: (res) => res.data,
  });
}

export function useCreateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      name: string;
      trigger: string;
      isEnabled: boolean;
      steps: Array<{ type: "sms" | "email" | "push" | "wait" | "condition"; order: number; config: Record<string, unknown> }>;
    }) =>
      workflowsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.workflows.all });
    },
  });
}

export function useToggleWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, enabled }: { id: ID; enabled: boolean }) =>
      workflowsApi.toggle(id, enabled),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.workflows.all });
    },
  });
}

export function useUpdateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: ID;
      data: Partial<{
        name: string;
        trigger: string;
        isEnabled: boolean;
        steps: Array<{ type: "sms" | "email" | "push" | "wait" | "condition"; order: number; config: Record<string, unknown> }>;
      }>;
    }) =>
      workflowsApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.workflows.all });
    },
  });
}

// ─── Business ──────────────────────────────────────────────

export function useBusinessProfile() {
  return useQuery({
    queryKey: queryKeys.business.profile,
    queryFn: () => businessApi.getProfile(),
    select: (res) => res.data,
  });
}

export function useBusinessTeam(enabled = true) {
  return useQuery({
    queryKey: queryKeys.business.team,
    queryFn: () => businessApi.getTeam(),
    select: (res) => res.data,
    enabled,
  });
}

export function useBusinessSecurity(enabled = true) {
  return useQuery({
    queryKey: queryKeys.business.security,
    queryFn: () => businessApi.getSecurity(),
    select: (res) => res.data,
    enabled,
  });
}

export function useBusinessAuditLogs(enabled = true) {
  return useQuery({
    queryKey: queryKeys.business.auditLogs,
    queryFn: () => businessApi.getAuditLogs(),
    select: (res) => res.data,
    enabled,
  });
}

export function useUpdateBusinessProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<BusinessProfile>) => businessApi.updateProfile(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.business.profile });
    },
  });
}

export function useCreateTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      role: "owner" | "admin" | "stylist" | "receptionist";
    }) => businessApi.createTeamMember(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.business.team });
      qc.invalidateQueries({ queryKey: queryKeys.business.auditLogs });
    },
  });
}

export function useUpdateTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      data,
    }: {
      userId: ID;
      data: {
        firstName?: string;
        lastName?: string;
        role?: "owner" | "admin" | "stylist" | "receptionist";
        isActive?: boolean;
      };
    }) => businessApi.updateTeamMember(userId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.business.team });
      qc.invalidateQueries({ queryKey: queryKeys.business.auditLogs });
    },
  });
}

export function useUpdateBusinessSecurity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<BusinessProfile>) => businessApi.updateSecurity(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.business.security });
      qc.invalidateQueries({ queryKey: queryKeys.business.profile });
      qc.invalidateQueries({ queryKey: queryKeys.business.auditLogs });
    },
  });
}

export function useExportComplianceBundle() {
  return useMutation({
    mutationFn: () => businessApi.exportComplianceBundle(),
  });
}

export function useDeleteClientData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (clientId: ID) => businessApi.deleteClientData(clientId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.clients.all });
      qc.invalidateQueries({ queryKey: queryKeys.business.auditLogs });
    },
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: () => authApi.logout(),
  });
}
