import {
  ArrowRight,
  CalendarCheck,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  UserRoundSearch,
} from "lucide-react";
import { useNavigate } from "react-router";
import type { CSSProperties } from "react";
import landingImg from "../assets/landing.jpg";
import "./DashboardPages.css";

export default function LandingPage() {
  const navigate = useNavigate();
  const heroStyle = {
    "--landing-image": `url(${landingImg})`,
  } as CSSProperties;

  return (
    <main className="public-page">
      <header className="public-header">
        <button className="brand brand-button" type="button" onClick={() => navigate("/")}>
          <span className="brand-mark"><HeartPulse size={21} /></span>
          <span><strong>AUREVIA</strong><small>HEALTH</small></span>
        </button>
        <nav className="public-nav" aria-label="Main navigation">
          <button type="button" onClick={() => document.querySelector("#specialties")?.scrollIntoView({ behavior: "smooth" })}>Specialties</button>
          <button type="button" onClick={() => document.querySelector("#care")?.scrollIntoView({ behavior: "smooth" })}>Our care</button>
          <button type="button" onClick={() => navigate("/Login")}>Patient portal</button>
        </nav>
        <button className="public-login" type="button" onClick={() => navigate("/Login")}>Sign in</button>
      </header>

      <section className="public-hero" style={heroStyle}>
        <div className="public-hero-copy">
          <span className="public-eyebrow"><ShieldCheck size={16} /> Trusted clinical care</span>
          <h1>Exceptional care,<br /><em>centered around you.</em></h1>
          <p>Connect with experienced specialists and manage every step of your care in one secure place.</p>
          <div className="public-actions">
            <button className="primary-action" type="button" onClick={() => navigate("/registerform")}>
              <CalendarCheck size={18} /> Book an appointment
            </button>
            <button className="secondary-action" type="button" onClick={() => navigate("/Login")}>
              <UserRoundSearch size={18} /> Find a doctor
            </button>
          </div>
        </div>
      </section>

      <section className="public-trust" id="care">
        <article><ShieldCheck /><div><strong>Clinically trusted</strong><span>Connected, secure care</span></div></article>
        <article><Stethoscope /><div><strong>Expert specialists</strong><span>Care across 12+ departments</span></div></article>
        <article><CalendarCheck /><div><strong>Easy scheduling</strong><span>Appointments that fit your day</span></div></article>
      </section>

      <section className="public-specialties" id="specialties">
        <div>
          <span className="section-kicker">Find the right care</span>
          <h2>Care for every stage of life</h2>
        </div>
        <button type="button" onClick={() => navigate("/Login")}>View all specialties <ArrowRight size={17} /></button>
      </section>
    </main>
  );
}


