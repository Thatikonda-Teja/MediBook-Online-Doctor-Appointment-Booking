import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import {
  createAppointmentCheckout,
  getDepartments,
  getDoctors,
  loginUser,
  registerPatient,
  verifyAppointmentPayment,
} from "../src/api";
import { appointment, department, doctor } from "./fixtures";

vi.mock("../src/HealthCare/dashboards/AdminDashboard", () => ({
  default: () => <p>Admin workspace</p>,
}));

vi.mock("../src/HealthCare/dashboards/DoctorDashboard", () => ({
  default: () => <p>Doctor workspace</p>,
}));

vi.mock("../src/HealthCare/dashboards/PatientDashboard", () => ({
  default: () => <p>Patient workspace</p>,
}));

vi.mock("../src/api", () => ({
  createAppointmentCheckout: vi.fn(),
  verifyAppointmentPayment: vi.fn(),
  getAdminAppointments: vi.fn(),
  getAdminDoctors: vi.fn(),
  getDashboardStats: vi.fn(),
  getDepartments: vi.fn(),
  getDoctors: vi.fn(),
  getMyAppointments: vi.fn(),
  getMyDoctorAppointments: vi.fn(),
  getPatients: vi.fn(),
  getRefundAttentionItems: vi.fn(),
  loginUser: vi.fn(),
  registerPatient: vi.fn(),
  logoutUser: vi.fn(),
  uploadAppointmentDocument: vi.fn(),
  downloadAppointmentDocument: vi.fn(),
  updateDoctorConsultationFee: vi.fn(),
}));

function setRoute(path: string) {
  window.history.replaceState({}, "", path);
}

function setSession(roles: string[]) {
  localStorage.setItem("authToken", "test-token");
  localStorage.setItem(
    "authUser",
    JSON.stringify({
      id: 7,
      username: "Test Patient",
      useremail: "patient@example.com",
      roles,
    }),
  );
}

describe("application routes and authentication", () => {
  beforeEach(() => {
    localStorage.clear();
    setRoute("/");
    vi.mocked(getDepartments).mockResolvedValue([department]);
    vi.mocked(getDoctors).mockResolvedValue([doctor]);
      vi.mocked(createAppointmentCheckout).mockResolvedValue({
        appointmentId: appointment.id,
        doctorName: doctor.name,
        amountPaise: 75000,
        currency: "INR",
        keyId: "rzp_test_key",
        orderId: "order_test",
        expiresAt: "2099-01-15T10:00:00.000Z",
      });
      vi.mocked(verifyAppointmentPayment).mockResolvedValue(appointment);
    vi.mocked(loginUser).mockReset();
    vi.mocked(registerPatient).mockResolvedValue(undefined);
  });

  afterEach(() => {
    localStorage.clear();
    setRoute("/");
  });

  it.each([
    ["/registerform", "Join Aurevia Health"],
    ["/successMessage", "Registration Successful"],
    ["/Login", "Sign in to Aurevia"],
    ["/unauthorized", "Access denied"],
  ])("renders the existing public route %s", async (path, heading) => {
    setRoute(path);
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: heading }),
    ).toBeInTheDocument();
  });

  it("renders the public landing route", async () => {
    render(<App />);
    expect(
      await screen.findByRole("button", { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it("renders the patient booking welcome route for a signed-in patient", async () => {
    setSession(["PATIENT"]);
    setRoute("/BookingAppointmentMessage");
    render(<App />);

    expect(
      await screen.findByRole("link", { name: "Book Appointment" }),
    ).toBeInTheDocument();
  });

  it("redirects an unauthenticated patient route to login", async () => {
    setRoute("/Appointment");
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Sign in to Aurevia" }),
    ).toBeInTheDocument();
  });

  it("denies a patient access to the admin dashboard", async () => {
    setSession(["PATIENT"]);
    setRoute("/dashboard/admin");
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Access denied" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["/dashboard/admin", ["ADMIN"], "Admin workspace"],
    ["/dashboard/doctor", ["DOCTOR"], "Doctor workspace"],
    ["/dashboard/doctor", ["ADMIN"], "Doctor workspace"],
    ["/dashboard/patient", ["PATIENT"], "Patient workspace"],
    ["/dashboard/patient", ["ADMIN"], "Patient workspace"],
  ])("allows the configured role at %s", async (path, roles, content) => {
    setSession(roles);
    setRoute(path);
    render(<App />);
    expect(await screen.findByText(content)).toBeInTheDocument();
  });

  it("renders a not-found page for unknown paths", async () => {
    setRoute("/not-a-route");
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
  });

  it("logs in, persists the JWT, and routes the patient to booking", async () => {
    vi.mocked(loginUser).mockResolvedValue({
      access_token: "patient-token",
      user: {
        id: 7,
        username: "Test Patient",
        useremail: "patient@example.com",
        roles: ["PATIENT"],
      },
    });
    setRoute("/Login");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "PATIENT@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByRole("heading", { name: "Book a consultation" }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("authToken")).toBe("patient-token");
    expect(vi.mocked(loginUser)).toHaveBeenCalledWith({
      useremail: "patient@example.com",
      userpassword: "password123",
    });
    await waitFor(() => expect(getDepartments).toHaveBeenCalled());
  });

  it("registers a patient and returns them to login", async () => {
    setRoute("/registerform");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Test Patient" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "PATIENT@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByRole("heading", { name: "Sign in to Aurevia" }),
    ).toBeInTheDocument();
    expect(vi.mocked(registerPatient)).toHaveBeenCalledWith({
      username: "Test Patient",
      useremail: "patient@example.com",
      userpassword: "password123",
    });
  });

  it("starts a paid appointment checkout", async () => {
    setSession(["PATIENT"]);
    setRoute("/Appointment");
    window.Razorpay = class {
      open() {}
      on() {}
    } as unknown as typeof window.Razorpay;
    render(<App />);

    await screen.findByRole("heading", { name: "Book a consultation" });
    fireEvent.change(screen.getByLabelText("Doctor"), {
      target: { value: String(doctor.id) },
    });
    fireEvent.change(screen.getByLabelText("Date"), {
      target: { value: "2099-01-15" },
    });
    fireEvent.change(screen.getByLabelText("Time"), {
      target: { value: "14:30" },
    });
    fireEvent.change(screen.getByLabelText("Reason for visit (optional)"), {
      target: { value: "Annual check-up" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Continue to payment" }),
    );

    await waitFor(() =>
      expect(vi.mocked(createAppointmentCheckout)).toHaveBeenCalledWith({
        doctorId: doctor.id,
        appointmentDate: "2099-01-15",
        appointmentTime: "14:30",
        reason: "Annual check-up",
        checkoutRequestId: expect.any(String),
      }),
    );
    expect(
      await screen.findByRole("button", { name: "Retry payment" }),
    ).toBeInTheDocument();
  });
});
