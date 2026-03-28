// ─── Entity Models ─────────────────────────────────────────
// Derived from the prototype's data structures, normalized for a real backend.

export type ID = string;
export type ISODate = string; // "2026-03-18T09:00:00Z"
export type Currency = number; // cents — always store money in cents

// ─── Client ────────────────────────────────────────────────

export type ClientTag =
  | "VIP"
  | "New Client"
  | "Color Client"
  | "Beard"
  | "Referral"
  | "Win-back"
  | "Birthday"
  | "Lapsed";

export interface ContactPreferences {
  doNotDisturb: boolean;
  noSms: boolean;
  noEmail: boolean;
}

export interface Client {
  id: ID;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  avatarUrl: string | null;
  tags: ClientTag[];
  contactPreferences: ContactPreferences;
  notes: string;
  favoriteService: string | null;
  loyaltyPoints: number;
  totalSpent: Currency;
  visitCount: number;
  lastVisitAt: ISODate | null;
  createdAt: ISODate;
  updatedAt: ISODate;
}

// ─── Appointment ───────────────────────────────────────────

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export interface Appointment {
  id: ID;
  clientId: ID;
  serviceId: ID;
  /** ISO datetime for start */
  startsAt: ISODate;
  /** Duration in minutes */
  durationMinutes: number;
  status: AppointmentStatus;
  notes: string;
  createdAt: ISODate;
  updatedAt: ISODate;
  client?: Pick<Client, "id" | "firstName" | "lastName" | "avatarUrl">;
  service?: Pick<Service, "id" | "name" | "durationMinutes" | "price">;
}

// ─── Service ───────────────────────────────────────────────

export type ServiceCategory =
  | "Cuts"
  | "Grooming"
  | "Color"
  | "Packages"
  | "Styling";

export interface Service {
  id: ID;
  name: string;
  category: ServiceCategory;
  durationMinutes: number;
  price: Currency;
  isActive: boolean;
  bookingCount: number;
  createdAt: ISODate;
  updatedAt: ISODate;
}

// ─── Payment / Invoice ─────────────────────────────────────

export type PaymentMethod = "card" | "cash" | "apple_pay" | "google_pay" | "ach";
export type PaymentStatus = "pending" | "paid" | "refunded" | "failed";

export interface Payment {
  id: ID;
  invoiceNumber: string;
  clientId: ID;
  appointmentId: ID | null;
  serviceId: ID;
  amount: Currency;
  tip: Currency;
  method: PaymentMethod;
  status: PaymentStatus;
  paidAt: ISODate | null;
  createdAt: ISODate;
}

// ─── Membership ────────────────────────────────────────────

export type MembershipStatus = "active" | "paused" | "cancelled";

export interface MembershipPlan {
  id: ID;
  name: string;
  price: Currency;
  perks: string[];
  isActive: boolean;
  createdAt?: ISODate;
  updatedAt?: ISODate;
}

export interface Membership {
  id: ID;
  clientId: ID;
  planId: ID;
  status: MembershipStatus;
  startedAt: ISODate;
  nextBillingAt: ISODate | null;
}

// ─── Review ────────────────────────────────────────────────

export type ReviewPlatform = "google" | "yelp" | "instagram" | "in_app";

export interface Review {
  id: ID;
  clientId: ID;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  platform: ReviewPlatform;
  reply: string | null;
  createdAt: ISODate;
}

// ─── Workflow / Automation ─────────────────────────────────

export interface Workflow {
  id: ID;
  name: string;
  trigger: string;
  isEnabled: boolean;
  steps: WorkflowStep[];
}

export interface WorkflowStep {
  id: ID;
  type: "sms" | "email" | "push" | "wait" | "condition";
  config: Record<string, unknown>;
  order: number;
}

// ─── Loyalty ───────────────────────────────────────────────

export type LoyaltyTier = "bronze" | "silver" | "gold" | "platinum";

export interface LoyaltyTierConfig {
  tier: LoyaltyTier;
  minPoints: number;
  maxPoints: number | null;
  discountPercent: number;
  perks: string[];
}

// ─── Business Settings ─────────────────────────────────────

export interface BusinessHours {
  dayOfWeek: number; // 0 = Sunday
  isOpen: boolean;
  openTime: string; // "09:00"
  closeTime: string; // "18:00"
}

export interface BusinessProfile {
  id: ID;
  name: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  bookingUrl: string;
  stylistType: string;
  timezone: string;
  securityContactEmail: string;
  ssoProvider: string | null;
  ssoEntryPoint: string | null;
  ssoIssuer: string | null;
  ssoAudience: string | null;
  allowedEmailDomains: string[];
  dataRetentionDays: number;
  backupCadence: "daily" | "twice_daily" | "hourly";
  backupRegion: string;
  hours: BusinessHours[];
}

export interface BusinessTeamMember {
  id: ID;
  email: string;
  role: "owner" | "stylist" | "receptionist" | "admin";
  isActive: boolean;
  profile: {
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface AuditLogEntry {
  id: ID;
  businessId: ID;
  actorUserId: ID | null;
  scope: string;
  action: string;
  targetType: string;
  targetId: ID | null;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: ISODate;
  actorUser?: {
    id: ID;
    email: string;
    firstName: string;
    lastName: string;
  } | null;
}

export interface ComplianceExportBundle {
  exportedAt: ISODate;
  business: BusinessProfile;
  users: BusinessTeamMember[];
  clients: Client[];
  services: Service[];
  appointments: Appointment[];
  payments: Payment[];
  reviews: Review[];
  membershipPlans: MembershipPlan[];
  memberships: Membership[];
  workflows: Workflow[];
  auditLogs: AuditLogEntry[];
}

// ─── Auth ──────────────────────────────────────────────────

export interface User {
  id: ID;
  email: string;
  role: "owner" | "stylist" | "receptionist" | "admin";
  isActive: boolean;
  businessId: ID;
  profile: {
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
}

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  bootstrapError: string | null;
}

// ─── API Envelope ──────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  meta?: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

// ─── Navigation ────────────────────────────────────────────

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Calendar: undefined;
  Clients: undefined;
  Payments: undefined;
  More: undefined;
};

export type ClientStackParamList = {
  ClientList: undefined;
  ClientDetail: { clientId: ID };
  ClientEdit: { clientId?: ID };
};

export type CalendarStackParamList = {
  CalendarView: undefined;
  AppointmentDetail: { appointmentId: ID };
  AppointmentEdit: { appointmentId?: ID; clientId?: ID };
};

export type PaymentsStackParamList = {
  PaymentsList: undefined;
  PaymentCreate: { clientId?: ID } | undefined;
  PaymentDetail: { paymentId: ID };
};

export type MoreStackParamList = {
  MoreHome: undefined;
  TeamManagement: undefined;
  SecuritySettings: undefined;
  AuditLogs: undefined;
  ComplianceTools: undefined;
  Services: undefined;
  ServiceEdit: { serviceId?: ID } | undefined;
  Loyalty: undefined;
  Memberships: undefined;
  Marketing: undefined;
  Reviews: undefined;
  Workflows: undefined;
  Billing: undefined;
  Settings: undefined;
};
