import { useState } from "react";
import { showError, showSuccess } from "../Toastify"
import { useNavigate } from "react-router";
import { loginUser } from "../api";
import { HeartPulse, LockKeyhole, Mail } from "lucide-react";
import type { ChangeEvent, FormEvent } from "react";
import "./Style.css";

export default function LogIn() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const onEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
        setEmail(event.target.value);
    }

    const onPasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
        setPassword(event.target.value);
    }
    async function onLogIn(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSubmitting(true);
        try {
            const result = await loginUser({
                useremail: email.trim().toLowerCase(),
                userpassword: password,
            });
            localStorage.setItem("authToken", result.access_token);
            localStorage.setItem("authUser", JSON.stringify(result.user));
            showSuccess("Logged in successfully");
            if (result.user.roles.includes("ADMIN")) {
                navigate("/dashboard/admin");
            } else if (result.user.roles.includes("DOCTOR")) {
                navigate("/dashboard/doctor");
            } else if (result.user.roles.includes("PATIENT")) {
                navigate("/Appointment");
            } else {
                navigate("/unauthorized");
            }
        } catch (error) {
            showError(error instanceof Error ? error.message : "Unable to log in.");
        } finally {
            setIsSubmitting(false);
        }
    }
    return (
        <main className="auth-page">
            <section className="auth-brand-panel">
                <button className="brand brand-button" type="button" onClick={() => navigate("/")}>
                    <span className="brand-mark"><HeartPulse size={21} /></span>
                    <span><strong>AUREVIA</strong><small>HEALTH</small></span>
                </button>
                <div className="auth-brand-copy">
                    <span>Secure patient access</span>
                    <h1>Care that stays<br />connected.</h1>
                    <p>Access appointments, documents, and your care team in one trusted place.</p>
                </div>
            </section>
            <section className="auth-form-panel">
                <div className="auth-form-wrap">
                    <span className="section-kicker">Welcome back</span>
                    <h2>Sign in to Aurevia</h2>
                    <p>Enter your account details to continue.</p>
                    <form className="auth-form" onSubmit={onLogIn}>
                        <label htmlFor="email">Email address
                            <span className="auth-input"><Mail size={17} /><input type="email" id="email" value={email} onChange={onEmailChange} placeholder="you@example.com" required /></span>
                        </label>
                        <label htmlFor="password">Password
                            <span className="auth-input"><LockKeyhole size={17} /><input type="password" id="password" value={password} onChange={onPasswordChange} placeholder="Enter your password" required /></span>
                        </label>
                        <button type="submit" className="auth-submit" disabled={isSubmitting}>
                            {isSubmitting ? "Signing in..." : "Sign in"}
                        </button>
                    </form>
                    <p className="auth-switch">New to Aurevia? <button type="button" onClick={() => navigate("/registerform")}>Create an account</button></p>
                </div>
            </section>
        </main>
    )
}