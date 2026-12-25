import axios from "axios";

const API_BASE_URL = (
  process.env.REACT_APP_API_URL || "http://localhost:3003"
).replace(/\/+$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const responseData = error.response?.data;
    const message = Array.isArray(responseData?.message)
      ? responseData.message.join(", ")
      : responseData?.message ||
        (error.response
          ? `API request failed (${error.response.status})`
          : `Unable to connect to API at ${API_BASE_URL}. ${error.message}`);

    return Promise.reject(new Error(message));
  },
);

export async function apiRequest(
  path,
  { method = "GET", body, params } = {},
) {
  const response = await apiClient.request({
    url: path,
    method,
    ...(body === undefined ? {} : { data: body }),
    ...(params === undefined ? {} : { params }),
  });
  return response.data;
}

export function getDepartments() {
  return apiRequest("/departments");
}

export function getDoctors(departmentId) {
  return apiRequest("/doctors", {
    params: departmentId ? { departmentId } : undefined,
  });
}

export function registerPatient(user) {
  return apiRequest("/auth/register", { method: "POST", body: user });
}

export function loginUser(credentials) {
  return apiRequest("/auth/login", { method: "POST", body: credentials });
}

export function logoutUser() {
  return apiRequest("/auth/logout", { method: "POST" });
}

export function createAppointment(appointment) {
  return apiRequest("/appointments", { method: "POST", body: appointment });
}

export function getMyAppointments() {
  return apiRequest("/appointments/my");
}

debugger ; export async function uploadAppointmentDocument(appointmentId, file , fileType) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("fileType",fileType)
  const response = await apiClient.post(
    `/appointments/${appointmentId}/documents`,
    formData,
  );
  console.log("form datea:", formData);
  console.log("uploadAppointmentDocument response:", response.data);
  return response.data;
}

export async function downloadAppointmentDocument(appointmentId, documentId) {
  const response = await apiClient.get(
    `/appointments/${appointmentId}/documents/${documentId}/download`,
    { responseType: "blob" },
  );
  return response.data;
}

export function getDashboardStats() {
  return apiRequest("/admin/dashboard/stats");
}

export function getPatients() {
  return apiRequest("/admin/patients");
}

export function getAdminAppointments(filters = {}) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""),
  );
  return apiRequest("/admin/appointments", { params });
}

export function getMyDoctorAppointments() {
  return apiRequest("/doctors/me/appointments");
}
