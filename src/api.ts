import axios from "axios";
import type { Method } from "axios";
import type {
  AdminAppointmentFilters,
  Appointment,
  AppointmentDocument,
  AppointmentQuery,
  AppointmentStatusOption,
  CheckoutSession,
  CreateCheckoutRequest,
  DashboardStats,
  Department,
  Doctor,
  DoctorAppointmentPage,
  LoginRequest,
  LoginResponse,
  PatientSummary,
  PatientAppointmentPage,
  PaymentStatus,
  RefundAttentionItem,
  RegisterPatientRequest,
  VerifyPaymentRequest,
} from "./types";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3003"
).replace(/\/+$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const responseData = axios.isAxiosError<ApiErrorResponse>(error)
      ? error.response?.data
      : undefined;
    const message = Array.isArray(responseData?.message)
      ? responseData.message.join(", ")
      : responseData?.message ||
        (axios.isAxiosError(error) && error.response
          ? `API request failed (${error.response.status})`
          : `Unable to connect to API at ${API_BASE_URL}. ${
              error instanceof Error ? error.message : "Unknown network error"
            }`);

    return Promise.reject(new Error(message));
  },
);

interface ApiErrorResponse {
  message?: string | string[];
}

interface ApiRequestOptions {
  method?: Method;
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
}

export async function apiRequest<TResponse>(
  path: string,
  { method = "GET", body, params }: ApiRequestOptions = {},
): Promise<TResponse> {
  const response = await apiClient.request<TResponse>({
    url: path,
    method,
    ...(body === undefined ? {} : { data: body }),
    ...(params === undefined ? {} : { params }),
  });
  return response.data;
}

export function getDepartments(): Promise<Department[]> {
  return apiRequest("/departments");
}

export function getDoctors(departmentId?: string): Promise<Doctor[]> {
  return apiRequest("/doctors", {
    params: departmentId ? { departmentId } : undefined,
  });
}

export function getMyDoctorProfile(): Promise<Doctor> {
  return apiRequest("/doctors/me");
}

export function getAdminDoctors(): Promise<Doctor[]> {
  return apiRequest("/admin/doctors");
}

export function updateDoctorConsultationFee(
  doctorId: number,
  consultationFeePaise: number,
): Promise<Doctor> {
  return apiRequest(`/admin/doctors/${doctorId}/consultation-fee`, {
    method: "PATCH",
    body: { consultationFeePaise },
  });
}

export function registerPatient(
  user: RegisterPatientRequest,
): Promise<unknown> {
  return apiRequest("/auth/register", { method: "POST", body: user });
}

export function loginUser(credentials: LoginRequest): Promise<LoginResponse> {
  return apiRequest("/auth/login", { method: "POST", body: credentials });
}

export function logoutUser(): Promise<unknown> {
  return apiRequest("/auth/logout", { method: "POST" });
}

export function createAppointmentCheckout(
  appointment: CreateCheckoutRequest,
): Promise<CheckoutSession> {
  return apiRequest("/payments/checkout", { method: "POST", body: appointment });
}

export function verifyAppointmentPayment(
  payment: VerifyPaymentRequest,
): Promise<Appointment> {
  return apiRequest("/payments/verify", { method: "POST", body: payment });
}

export function getAppointmentPaymentStatus(
  appointmentId: number,
): Promise<PaymentStatus> {
  return apiRequest(`/payments/appointments/${appointmentId}/status`);
}

export function getRefundAttentionItems(): Promise<RefundAttentionItem[]> {
  return apiRequest("/admin/payments/refund-attention");
}

export function getMyAppointments(
  query: AppointmentQuery = {},
): Promise<PatientAppointmentPage> {
  return apiRequest("/appointments/my", { params: { ...query } });
}

export function getAppointmentStatuses(): Promise<AppointmentStatusOption[]> {
  return apiRequest("/appointments/statuses");
}

export async function uploadAppointmentDocument(
  appointmentId: number,
  file: File,
  fileType: string,
): Promise<AppointmentDocument> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("fileType", fileType);
  const response = await apiClient.post(
    `/appointments/${appointmentId}/documents`,
    formData,
  );
  return response.data;
}

export async function downloadAppointmentDocument(
  appointmentId: number,
  documentId: number,
): Promise<Blob> {
  const response = await apiClient.get(
    `/appointments/${appointmentId}/documents/${documentId}/download`,
    { responseType: "blob" },
  );
  return response.data;
}

export function getDashboardStats(): Promise<DashboardStats> {
  return apiRequest("/admin/dashboard/stats");
}

export function getPatients(): Promise<PatientSummary[]> {
  return apiRequest("/admin/patients");
}

export function getAdminAppointments(
  filters: AdminAppointmentFilters = {},
): Promise<Appointment[]> {
  const params: Record<string, string> = {};
  if (filters.doctorId) params.doctorId = filters.doctorId;
  if (filters.patientId) params.patientId = filters.patientId;
  return apiRequest("/admin/appointments", { params });
}

export function getMyDoctorAppointments(
  query: AppointmentQuery = {},
): Promise<DoctorAppointmentPage> {
  return apiRequest("/doctors/me/appointments", { params: { ...query } });
}
