import { Link, useLocation } from "react-router-dom";
import useLogout from "./useLogout";

export default function ConfirmationMessage() {
  const location = useLocation();
  const appointmentData = location.state;
  const { signOut, isSigningOut } = useLogout();

  return (
    <div className="confirmation flex flex-col justify-center align-center text-center">
      <div className="flex w-full justify-end p-4">
        <button
          type="button"
          onClick={signOut}
          disabled={isSigningOut}
          className="rounded bg-white px-5 py-2 font-semibold text-sky-800 hover:bg-gray-100 disabled:opacity-60"
        >
          {isSigningOut ? "Signing out..." : "Log out"}
        </button>
      </div>
      {appointmentData ? (
        <>
          <h1 className="text-4x1 md:text-5xl font-bold text-sky-800 mb-4 text-center p-4">
            Appointment Confirmation
          </h1>
          <p className="text-2xl md:text-3xl font-semibold text-green-800 mb-4 opacity-70">
            Appointment booked successfully
          </p>
          <div className="w-full max-w-[500px] mx-auto text-left px-4">
            <p className="text-2xl md:text-3xl text-white mb-2 opacity-70">
              Appointment ID: #{appointmentData.id}
            </p>
            <p className="text-2xl md:text-3xl text-white mb-2 opacity-70">
              Patient: {appointmentData.patient.username}
            </p>
            <p className="text-2xl md:text-3xl text-white mb-2 opacity-70">
              Doctor: {appointmentData.doctor.name}
            </p>
            <p className="text-2xl md:text-3xl text-white mb-2 opacity-70">
              Department: {appointmentData.doctor.department.departmentName}
            </p>
            <p className="text-2xl md:text-3xl text-white mb-2 opacity-70">
              Date: {appointmentData.appointmentDate}
            </p>
            <p className="text-2xl md:text-3xl text-white mb-2 opacity-70">
              Time: {appointmentData.appointmentTime.slice(0, 5)}
            </p>
            <p className="text-2xl md:text-3xl text-white mb-2 opacity-70">
              Status: {appointmentData.status}
            </p>
            {appointmentData.reportUploaded && (
              <p role="status">Report uploaded successfully.</p>
            )}
            {appointmentData.reportUploadError && (
              <p role="alert">
                Report upload failed: {appointmentData.reportUploadError} You
                can retry from My appointments.
              </p>
            )}
          </div>
          <div className="flex items-center justify-center">
            <Link
              to="/dashboard/patient"
              className="text-xl md:text-2xl text-white rounded bg-sky-700 p-4 w-[400px] h-auto mt-7 text-center opacity-70"
            >
              View My Appointments
            </Link>
          </div>
          <div className="flex items-center justify-center">
            <Link
              to="/Appointment"
              className="text-xl md:text-2xl text-white rounded bg-sky-700 p-4 w-[400px] h-auto mt-7 text-center opacity-70"
            >
              Book Another Appointment
            </Link>
          </div>
        </>
      ) : (
        <p role="status">Appointment details are unavailable.</p>
      )}
    </div>
  );
}
