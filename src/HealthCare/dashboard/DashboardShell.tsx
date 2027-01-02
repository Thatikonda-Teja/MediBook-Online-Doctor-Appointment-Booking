import { useState } from "react";
import type { ReactNode } from "react";
import {
  CalendarDays,
  ClipboardList,
  CircleDollarSign,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { getStoredUser } from "../../auth/session";
import useLogout from "../useLogout";
import "../DashboardPages.css";

interface DashboardNavigationItem {
  label: string;
  path: string;
  Icon: LucideIcon;
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  active?: string;
}

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <HeartPulse size={21} />
      </span>
      <span>
        <strong>AUREVIA</strong>
        <small>HEALTH</small>
      </span>
    </div>
  );
}

export default function DashboardShell({
  title,
  subtitle,
  children,
  active = "Overview",
}: DashboardShellProps) {
  const { signOut, isSigningOut } = useLogout();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const user = getStoredUser();
  const isAdmin = user?.roles.includes("ADMIN") ?? false;
  const isDoctor = user?.roles.includes("DOCTOR") ?? false;
  const roleLabel = isAdmin
    ? "Administrator"
    : isDoctor
      ? "Clinical physician"
      : "Patient";
  const homePath = isAdmin
    ? "/dashboard/admin"
    : isDoctor
      ? "/dashboard/doctor"
      : "/dashboard/patient";
  const items: DashboardNavigationItem[] = isAdmin
    ? [
        { label: "Overview", path: "/dashboard/admin", Icon: LayoutDashboard },
        { label: "Doctors", path: "/dashboard/doctor", Icon: Stethoscope },
        { label: "Patients", path: "/dashboard/patient", Icon: Users },
        { label: "Appointments", path: "/dashboard/admin", Icon: CalendarDays },
        {
          label: "Doctor consultation fees",
          path: "/dashboard/admin/doctor-consultation-fees",
          Icon: CircleDollarSign,
        },
      ]
    : isDoctor
      ? [
          {
            label: "Overview",
            path: "/dashboard/doctor",
            Icon: LayoutDashboard,
          },
          {
            label: "Appointments",
            path: "/dashboard/doctor",
            Icon: CalendarDays,
          },
        ]
      : [
          {
            label: "Overview",
            path: "/dashboard/patient",
            Icon: LayoutDashboard,
          },
          {
            label: "Appointments",
            path: "/dashboard/patient",
            Icon: CalendarDays,
          },
          { label: "Book visit", path: "/Appointment", Icon: ClipboardList },
        ];

  return (
    <div className="dashboard-layout">
      <aside className={`dashboard-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <Brand />
          <button
            className="sidebar-close"
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav
          className="sidebar-nav"
          aria-label="Primary dashboard navigation"
        >
          <span className="sidebar-label">Workspace</span>
          {items.map(({ label, path, Icon }) => (
            <Link
              key={label}
              className={active === label ? "active" : ""}
              to={path}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <button
          className="sidebar-signout"
          type="button"
          onClick={signOut}
          disabled={isSigningOut}
        >
          <LogOut size={18} />
          <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
        </button>
      </aside>
      {menuOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            className="mobile-menu"
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="dashboard-heading">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="topbar-profile"
            type="button"
            onClick={() => navigate(homePath)}
          >
            <span className="profile-avatar">
              {(user?.username || "U").slice(0, 1).toUpperCase()}
            </span>
            <span className="profile-copy">
              <strong>{user?.username || "User"}</strong>
              <small>{roleLabel}</small>
            </span>
          </button>
        </header>
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  );
}
