import { z } from "zod";

export const clientSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  email: z.string().email("Invalid email").or(z.literal("")),
  phone: z.string().min(10, "Phone must be at least 10 digits").max(15).or(z.literal("")),
  notes: z.string().max(500).optional(),
  favoriteService: z.string().nullable().optional(),
});
export type ClientFormData = z.infer<typeof clientSchema>;

export const appointmentSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  serviceId: z.string().min(1, "Service is required"),
  date: z.string().min(1, "Date is required"),
  time: z.string().min(1, "Time is required"),
  notes: z.string().max(500).optional(),
});
export type AppointmentFormData = z.infer<typeof appointmentSchema>;

export const serviceSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  category: z.enum(["Cuts", "Grooming", "Color", "Packages", "Styling"]),
  durationMinutes: z.number().min(5).max(480),
  price: z.number().min(0),
});
export type ServiceFormData = z.infer<typeof serviceSchema>;

export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
export type LoginFormData = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    businessName: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(8),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
export type SignupFormData = z.infer<typeof signupSchema>;

export const paymentSchema = z.object({
  clientId: z.string().min(1),
  serviceId: z.string().min(1),
  amount: z.number().min(0),
  tip: z.number().min(0).optional(),
  method: z.enum(["card", "cash", "apple_pay", "google_pay", "ach"]),
});
export type PaymentFormData = z.infer<typeof paymentSchema>;
