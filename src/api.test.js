import {
  createAppointment,
  getDepartments,
  getDoctors,
  logoutUser,
  apiClient,
} from "./api";

describe("API client", () => {
  const originalAdapter = apiClient.defaults.adapter;
  let requests;

  beforeEach(() => {
    requests = [];
    apiClient.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data: [],
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    localStorage.removeItem("authToken");
  });

  test("loads departments and doctors from the backend", async () => {
    await getDepartments();
    await getDoctors();
    await getDoctors("2");

    expect(apiClient.defaults.baseURL).toBe("http://localhost:3003");
    expect(requests.map(({ url, params }) => [url, params])).toEqual([
      ["/departments", undefined],
      ["/doctors", undefined],
      ["/doctors", { departmentId: "2" }],
    ]);
  });

  test("sends the signed-in patient token and appointment data without a patient id", async () => {
    localStorage.setItem("authToken", "test-token");

    await createAppointment({
      doctorId: 3,
      appointmentDate: "2026-12-20",
      appointmentTime: "14:30",
    });

    const request = requests[0];
    expect(request.headers.Authorization).toBe("Bearer test-token");
    expect(JSON.parse(request.data)).toEqual({
      doctorId: 3,
      appointmentDate: "2026-12-20",
      appointmentTime: "14:30",
    });
    expect(JSON.parse(request.data)).not.toHaveProperty("patientId");
  });

  test("posts to the logout endpoint with the active token", async () => {
    localStorage.setItem("authToken", "test-token");

    await logoutUser();

    expect(requests[0].url).toBe("/auth/logout");
    expect(requests[0].method).toBe("post");
    expect(requests[0].headers.Authorization).toBe("Bearer test-token");
  });

  test("normalizes backend error messages", async () => {
    apiClient.defaults.adapter = async (config) => {
      const error = new Error("Request failed");
      error.config = config;
      error.response = {
        data: { message: "Service unavailable" },
        status: 503,
        statusText: "Service Unavailable",
        headers: {},
        config,
      };
      throw error;
    };

    await expect(getDepartments()).rejects.toThrow("Service unavailable");
  });

  test("explains network failures using the configured API URL", async () => {
    apiClient.defaults.adapter = async () => {
      throw new Error("Network Error");
    };

    await expect(getDepartments()).rejects.toThrow(
      "Unable to connect to API at http://localhost:3003. Network Error",
    );
  });
});
