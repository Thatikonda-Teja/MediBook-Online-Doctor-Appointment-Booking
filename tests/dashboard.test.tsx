import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  getAppointmentStatuses,
  getAdminAppointments,
  getAdminDoctors,
  getDepartments,
  getDashboardStats,
  getDoctors,
  getMyDoctorProfile,
  getMyDoctorAppointments,
  getMyAppointments,
  getPatients,
  getRefundAttentionItems,
  logoutUser,
} from "../src/api";
import {
  doctor,
  doctorAppointmentPage,
  patientAppointmentPage,
} from "./fixtures";
import AdminDashboard from "../src/HealthCare/dashboards/AdminDashboard";
import DoctorConsultationFeesDashboard from "../src/HealthCare/dashboards/DoctorConsultationFeesDashboard";
import DoctorDashboard from "../src/HealthCare/dashboards/DoctorDashboard";
import ProtectedRoute from "../src/HealthCare/ProtectedRoute";

vi.mock("../src/api", () => ({
  getAppointmentStatuses: vi.fn(),
  getAdminAppointments: vi.fn(),
  getAdminDoctors: vi.fn(),
  getDepartments: vi.fn(),
  getDashboardStats: vi.fn(),
  getDoctors: vi.fn(),
  getMyAppointments: vi.fn(),
  getMyDoctorProfile: vi.fn(),
  getMyDoctorAppointments: vi.fn(),
  getPatients: vi.fn(),
  getRefundAttentionItems: vi.fn(),
  logoutUser: vi.fn(),
  updateDoctorConsultationFee: vi.fn(),
  uploadAppointmentDocument: vi.fn(),
  downloadAppointmentDocument: vi.fn(),
}));

function CurrentPath() {
  const location = useLocation();
  return <p>{location.pathname}</p>;
}

describe("dashboard access and sign out", () => {
  beforeEach(() => {
    localStorage.setItem("authToken", "test-token");
    localStorage.setItem(
      "authUser",
      JSON.stringify({
        id: 1,
        username: "Admin",
        useremail: "admin@example.com",
        roles: ["ADMIN"],
      }),
    );
    vi.mocked(getDashboardStats).mockResolvedValue({
      patients: 0,
      doctors: 0,
      departments: 0,
      appointments: 0,
    });
    vi.mocked(getAdminAppointments).mockResolvedValue([]);
    vi.mocked(getAdminDoctors).mockResolvedValue([]);
    vi.mocked(getRefundAttentionItems).mockResolvedValue([]);
    vi.mocked(getDoctors).mockResolvedValue([]);
    vi.mocked(getDepartments).mockResolvedValue([]);
    vi.mocked(getAppointmentStatuses).mockResolvedValue([]);
    vi.mocked(getMyDoctorAppointments).mockResolvedValue({
      ...doctorAppointmentPage,
      data: [],
    });
    vi.mocked(getMyDoctorProfile).mockResolvedValue(doctor);
    vi.mocked(getMyAppointments).mockResolvedValue(patientAppointmentPage);
    vi.mocked(getPatients).mockResolvedValue([]);
    vi.mocked(logoutUser).mockResolvedValue({ message: "Logged out" });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("calls the logout API, clears local credentials, and returns to login", async () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/admin"]}>
        <Routes>
          <Route path="/dashboard/admin" element={<AdminDashboard />} />
          <Route path="/Login" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }));

    await screen.findByText("/Login");
    await waitFor(() => expect(logoutUser).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem("authToken")).toBeNull();
    expect(localStorage.getItem("authUser")).toBeNull();
  });

  it("shows a doctor's assigned appointments without requesting admin patient data", async () => {
    localStorage.setItem(
      "authUser",
      JSON.stringify({
        id: 2,
        username: "Doctor",
        useremail: "doctor@example.com",
        roles: ["DOCTOR"],
      }),
    );
    vi.mocked(getMyDoctorAppointments).mockResolvedValue(doctorAppointmentPage);

    render(
      <MemoryRouter initialEntries={["/dashboard/doctor"]}>
        <Routes>
          <Route
            path="/dashboard/doctor"
            element={
              <ProtectedRoute requiredRole={["ADMIN", "DOCTOR"]}>
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/unauthorized" element={<p>Access denied</p>} />
        </Routes>
      </MemoryRouter>,
    );

    const currentHour = new Date().getHours();
    const expectedGreeting =
      currentHour < 12
        ? "Good morning"
        : currentHour < 18
          ? "Good afternoon"
          : "Good evening";
    expect(
      await screen.findByRole("heading", {
        name: `${expectedGreeting}, Doctor`,
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Test Patient")).toBeInTheDocument();
    expect(screen.getByText("patient@example.com")).toBeInTheDocument();
    expect(screen.queryByLabelText("Doctor name")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Filters and sorting" }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Doctor name")).toBeEnabled(),
    );
    expect(getMyDoctorAppointments).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      sortBy: "appointmentDate",
      sortOrder: "DESC",
    });
    expect(getPatients).not.toHaveBeenCalled();
    expect(getAdminAppointments).not.toHaveBeenCalled();
    expect(await screen.findAllByText("Consultation fee")).toHaveLength(2);
    expect(await screen.findAllByText("₹750.00")).toHaveLength(2);
    expect(getMyDoctorProfile).toHaveBeenCalledTimes(1);
  });

  it("links the admin sidebar directly to the doctor fee editor", async () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/admin"]}>
        <Routes>
          <Route path="/dashboard/admin" element={<AdminDashboard />} />
          <Route
            path="/dashboard/admin/doctor-consultation-fees"
            element={<DoctorConsultationFeesDashboard />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const feeLink = await screen.findByRole("link", {
      name: "Doctor consultation fees",
    });
    expect(feeLink).toHaveAttribute(
      "href",
      "/dashboard/admin/doctor-consultation-fees",
    );
    fireEvent.click(feeLink);
    expect(
      await screen.findByRole("heading", {
        name: "Manage consultation fees",
      }),
    ).toBeInTheDocument();
  });
});
