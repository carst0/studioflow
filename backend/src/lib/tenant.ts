import { prisma } from "./prisma";
import { NotFoundError, ConflictError } from "./errors";

export function assertAppointmentMatchesPaymentSelection(
  appointment: { clientId: string; serviceId: string },
  clientId: string,
  serviceId: string,
) {
  if (appointment.clientId !== clientId || appointment.serviceId !== serviceId) {
    throw new ConflictError("Appointment does not match the selected client and service");
  }
}

export async function requireClientForBusiness(businessId: string, clientId: string) {
  const client = await prisma.client.findFirst({
    where: { id: clientId, businessId },
    select: { id: true },
  });

  if (!client) {
    throw new NotFoundError("Client");
  }

  return client;
}

export async function requireServiceForBusiness(businessId: string, serviceId: string) {
  const service = await prisma.service.findFirst({
    where: { id: serviceId, businessId },
    select: { id: true },
  });

  if (!service) {
    throw new NotFoundError("Service");
  }

  return service;
}

export async function requireAppointmentForBusiness(businessId: string, appointmentId: string) {
  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, businessId },
    select: {
      id: true,
      clientId: true,
      serviceId: true,
      status: true,
    },
  });

  if (!appointment) {
    throw new NotFoundError("Appointment");
  }

  return appointment;
}

export async function requireMembershipPlanForBusiness(businessId: string, planId: string) {
  const plan = await prisma.membershipPlan.findFirst({
    where: { id: planId, businessId },
    select: { id: true, isActive: true },
  });

  if (!plan) {
    throw new NotFoundError("MembershipPlan");
  }

  return plan;
}

export async function assertPaymentRefsForBusiness(input: {
  businessId: string;
  clientId: string;
  serviceId: string;
  appointmentId?: string | null;
}) {
  const { businessId, clientId, serviceId, appointmentId } = input;

  await Promise.all([
    requireClientForBusiness(businessId, clientId),
    requireServiceForBusiness(businessId, serviceId),
  ]);

  if (!appointmentId) {
    return;
  }

  const appointment = await requireAppointmentForBusiness(businessId, appointmentId);
  assertAppointmentMatchesPaymentSelection(appointment, clientId, serviceId);
}
