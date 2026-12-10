import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import {
  getAdminAppointments,
  getDashboardStats,
  getDoctors,
  getMyDoctorAppointments,
  getPatients,
  logoutUser,
} from "../api";
import { AdminDashboard, DoctorDashboard } from "./DashboardPages";
import ProtectedRoute from "./ProtectedRoute";

jest.mock("../api", () => ({
  getAdminAppointments: jest.fn(),
  getDashboardStats: jest.fn(),
  getDoctors: jest.fn(),
  getMyDoctorAppointments: jest.fn(),
  getPatients: jest.fn(),
  logoutUser: jest.fn(),
}));

function CurrentPath() {
  const location = useLocation();
  return <p>{location.pathname}</p>;
}

describe("Dashboard sign out", () => {
  beforeEach(() => {
    localStorage.setItem("authToken", "test-token");
    localStorage.setItem(
      "authUser",
      JSON.stringify({
        id: 1,
        username: "Admin",
        roles: ["ADMIN"],
      }),
    );
    getDashboardStats.mockResolvedValue({
      patients: 0,
      doctors: 0,
      departments: 0,
      appointments: 0,
    });
    getAdminAppointments.mockResolvedValue([]);
    getDoctors.mockResolvedValue([]);
    getMyDoctorAppointments.mockResolvedValue([]);
    getPatients.mockResolvedValue([]);
    logoutUser.mockResolvedValue({ message: "Logged out successfully" });
  });

  afterEach(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    jest.clearAllMocks();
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

  it("shows doctors only appointments assigned to their linked profile", async () => {
    localStorage.setItem(
      "authUser",
      JSON.stringify({
        id: 2,
        username: "Doctor",
        roles: ["DOCTOR"],
      }),
    );
    getMyDoctorAppointments.mockResolvedValue([
      {
        id: 5,
        patient: { username: "Assigned Patient", useremail: "patient@example.com" },
        doctor: {
          name: "Dr. Smith",
          department: { departmentName: "Cardiology" },
        },
        appointmentDate: "2027-01-15",
        appointmentTime: "09:00:00",
        status: "CONFIRMED",
        reason: null,
      },
    ]);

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

    expect(await screen.findByText("Assigned Patient")).toBeInTheDocument();
    expect(screen.getByText("patient@example.com")).toBeInTheDocument();
    expect(getMyDoctorAppointments).toHaveBeenCalledTimes(1);
    expect(getPatients).not.toHaveBeenCalled();
    expect(getAdminAppointments).not.toHaveBeenCalled();
  });
});
