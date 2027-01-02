import { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  API_BASE_URL,
  apiClient,
  createAppointmentCheckout,
  downloadAppointmentDocument,
  getAppointmentStatuses,
  getAdminAppointments,
  getDepartments,
  getDoctors,
  getMyAppointments,
  getMyDoctorProfile,
  getMyDoctorAppointments,
  getPatients,
  logoutUser,
  registerPatient,
  uploadAppointmentDocument,
} from "../src/api";

describe("API client", () => {
  const originalAdapter = apiClient.defaults.adapter;
  let requests: InternalAxiosRequestConfig[];

  beforeEach(() => {
    requests = [];
    apiClient.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data: [],
        status: 200,
        statusText: "OK",
        headers: new AxiosHeaders(),
        config,
      };
    };
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    localStorage.removeItem("authToken");
  });

  it("loads departments and doctors from the configured backend", async () => {
    await getDepartments();
    await getDoctors();
    await getDoctors("2");
    await getAppointmentStatuses();

    expect(API_BASE_URL).toBe("http://localhost:3003");
    expect(requests.map(({ url, params }) => [url, params])).toEqual([
      ["/departments", undefined],
      ["/doctors", undefined],
      ["/doctors", { departmentId: "2" }],
      ["/appointments/statuses", undefined],
    ]);
  });

  it("sends the signed-in patient's checkout data without a patient id", async () => {
    localStorage.setItem("authToken", "test-token");

    await createAppointmentCheckout({
      doctorId: 3,
      appointmentDate: "2099-01-15",
      appointmentTime: "14:30",
      checkoutRequestId: "94fa52bb-94ef-44a4-aea5-eeb095f67d1b",
    });

    const request = requests[0];
    expect(request.url).toBe("/payments/checkout");
    expect(request.method).toBe("post");
    expect(request.headers.get("Authorization")).toBe("Bearer test-token");
    expect(JSON.parse(request.data as string)).toEqual({
      doctorId: 3,
      appointmentDate: "2099-01-15",
      appointmentTime: "14:30",
      checkoutRequestId: "94fa52bb-94ef-44a4-aea5-eeb095f67d1b",
    });
    expect(JSON.parse(request.data as string)).not.toHaveProperty("patientId");
  });

  it("posts to the logout endpoint with the active token", async () => {
    localStorage.setItem("authToken", "test-token");

    await logoutUser();

    expect(requests[0].url).toBe("/auth/logout");
    expect(requests[0].method).toBe("post");
    expect(requests[0].headers.get("Authorization")).toBe("Bearer test-token");
  });

  it("preserves patient registration and admin query contracts", async () => {
    const registration = {
      username: "Test Patient",
      useremail: "patient@example.com",
      userpassword: "password123",
    };
    await registerPatient(registration);
    await getPatients();
    await getAdminAppointments({ doctorId: "2", patientId: "7" });

    expect(requests.map(({ url, params }) => [url, params])).toEqual([
      ["/auth/register", undefined],
      ["/admin/patients", undefined],
      ["/admin/appointments", { doctorId: "2", patientId: "7" }],
    ]);
    expect(JSON.parse(requests[0].data as string)).toEqual(registration);
  });

  it("sends appointment filters and pagination to the backend", async () => {
    const query = {
      dateFrom: "2026-10-01",
      dateTo: "2026-10-31",
      timeFrom: "09:00",
      timeTo: "17:00",
      doctorName: "Asha",
      departmentName: "Cardiology",
      status: "CONFIRMED",
      page: 2,
      limit: 20,
      sortBy: "doctorName" as const,
      sortOrder: "ASC" as const,
    };

    await getMyAppointments(query);
    await getMyDoctorAppointments(query);

    expect(requests.map(({ url, params }) => [url, params])).toEqual([
      ["/appointments/my", query],
      ["/doctors/me/appointments", query],
    ]);
  });

  it("loads the signed-in doctor's profile", async () => {
    localStorage.setItem("authToken", "doctor-token");

    await getMyDoctorProfile();

    expect(requests[0].url).toBe("/doctors/me");
    expect(requests[0].headers.get("Authorization")).toBe(
      "Bearer doctor-token",
    );
  });

  it("preserves appointment document upload and download contracts", async () => {
    const report = new File(["report"], "lab-report.pdf", {
      type: "application/pdf",
    });

    await uploadAppointmentDocument(42, report, "medical-report");
    await downloadAppointmentDocument(42, 9);

    const uploadData = requests[0].data as FormData;
    expect(requests[0].url).toBe("/appointments/42/documents");
    expect(uploadData.get("file")).toBe(report);
    expect(uploadData.get("fileType")).toBe("medical-report");
    expect(requests[1].url).toBe("/appointments/42/documents/9/download");
    expect(requests[1].responseType).toBe("blob");
  });

  it("normalizes backend error messages", async () => {
    apiClient.defaults.adapter = async (config) => {
      throw {
        config,
        isAxiosError: true,
        response: {
          data: { message: "Service unavailable" },
          status: 503,
          statusText: "Service Unavailable",
          headers: new AxiosHeaders(),
          config,
        },
      };
    };

    await expect(getDepartments()).rejects.toThrow("Service unavailable");
  });

  it("explains network failures using the configured API URL", async () => {
    apiClient.defaults.adapter = async () => {
      throw new Error("Network Error");
    };

    await expect(getDepartments()).rejects.toThrow(
      `Unable to connect to API at ${API_BASE_URL}. Network Error`,
    );
  });
});
