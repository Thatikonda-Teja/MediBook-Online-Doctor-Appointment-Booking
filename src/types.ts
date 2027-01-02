export type UserRole = "ADMIN" | "DOCTOR" | "PATIENT" | (string & {});

export interface AuthUser {
  id: number;
  username: string;
  useremail: string;
  roles: UserRole[];
}

export interface LoginResponse {
  access_token: string;
  user: AuthUser;
}

export interface RegisterPatientRequest {
  username: string;
  useremail: string;
  userpassword: string;
}

export interface LoginRequest {
  useremail: string;
  userpassword: string;
}

export interface Department {
  id: number;
  departmentName: string;
  description: string | null;
  isActive: boolean;
}

export interface Doctor {
  id: number;
  name: string;
  specialization: string;
  isActive: boolean;
  consultationFeePaise: number | null;
  department: Department;
}

export interface PatientSummary {
  id: number;
  username: string;
  useremail: string;
}

export interface AppointmentDocument {
  id: number;
  originalName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
  fileType: string;
}

export interface Appointment {
  id: number;
  patient: PatientSummary;
  doctor: Doctor;
  appointmentDate: string;
  appointmentTime: string;
  reason: string | null;
  status: string;
  consultationFeePaise: number | null;
  paymentStatus: string;
  paymentCurrency: string;
  createdAt: string;
  documents?: AppointmentDocument[];
}

export interface AppointmentStatusOption {
  code: string;
  label: string;
}

export type AppointmentSortBy =
  | "appointmentDate"
  | "appointmentTime"
  | "doctorName"
  | "departmentName"
  | "status";

export type AppointmentSortOrder = "ASC" | "DESC";

export interface AppointmentQuery {
  dateFrom?: string;
  dateTo?: string;
  timeFrom?: string;
  timeTo?: string;
  doctorName?: string;
  departmentName?: string;
  status?: string;
  page?: number;
  limit?: number;
  sortBy?: AppointmentSortBy;
  sortOrder?: AppointmentSortOrder;
}

export interface AppointmentPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PatientAppointmentSummary {
  upcomingCount: number;
  pastCount: number;
  documentCount: number;
  nextAppointment: Appointment | null;
}

export interface DoctorAppointmentSummary {
  totalCount: number;
  todayCount: number;
  pendingCount: number;
}

export interface PatientAppointmentPage {
  data: Appointment[];
  pagination: AppointmentPagination;
  summary: PatientAppointmentSummary;
}

export interface DoctorAppointmentPage {
  data: Appointment[];
  pagination: AppointmentPagination;
  summary: DoctorAppointmentSummary;
}

export interface CreateAppointmentRequest {
  doctorId: number;
  appointmentDate: string;
  appointmentTime: string;
  reason?: string;
}

export interface CreateCheckoutRequest extends CreateAppointmentRequest {
  checkoutRequestId: string;
}

export interface CheckoutSession {
  appointmentId: number;
  doctorName: string;
  amountPaise: number;
  currency: string;
  keyId: string;
  orderId: string;
  expiresAt: string;
}

export interface VerifyPaymentRequest {
  appointmentId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface PaymentStatus {
  appointmentId: number;
  paymentStatus: string;
  amountPaise: number | null;
  currency: string;
  expiresAt: string | null;
}

export interface RefundAttentionItem {
  id: number;
  patient: PatientSummary;
  doctor: Doctor;
  appointmentDate: string;
  appointmentTime: string;
  consultationFeePaise: number | null;
  paymentCurrency: string;
  paymentStatus: string;
  razorpayPaymentId: string | null;
}

export interface DashboardStats {
  patients: number;
  doctors: number;
  departments: number;
  appointments: number;
}

export interface AdminAppointmentFilters {
  doctorId?: string;
  patientId?: string;
}
