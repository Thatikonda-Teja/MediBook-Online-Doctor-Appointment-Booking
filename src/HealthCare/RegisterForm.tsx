import './Style.css'
import { useState } from "react";
import { showError, showSuccess } from '../Toastify';
import { useNavigate } from 'react-router';
import { registerPatient } from "../api";
import { HeartPulse } from "lucide-react";
import type { ChangeEvent, FormEvent } from "react";

export default function RegisterForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();
  const onNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value)
  }

  const onEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value)
  }

  const onPasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value)
  }

  // Simple email regex
  function validateEmail(email: string) {
    return /\S+@\S+\.\S+/.test(email);
  }

  // Password: at least 8 characters, including letters and numbers.
  const validatePassword = (password: string) =>
    password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email) {
      showError("Email is required ❌");
      return; // stop the function here
    }
    if (!validateEmail(email)) {
      showError("Invalid email format ❌");
      return;
    }
    if (!password) {
      showError("Password is required ❌");
      return;
    }
    if (!validatePassword(password)) {
      showError("Password must be at least 8 characters and contain letters & numbers ❌");
      return;
    }

    setIsSubmitting(true);
    try {
      await registerPatient({
        username: name.trim(),
        useremail: email.trim().toLowerCase(),
        userpassword: password,
      });
      showSuccess("Registration successful. Please log in.");
      navigate('/Login');
    } catch (error) {
      showError(error instanceof Error ? error.message : "Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <button className="brand brand-button" type="button" onClick={() => navigate("/")}>
          <span className="brand-mark"><HeartPulse size={21} /></span>
          <span><strong>AUREVIA</strong><small>HEALTH</small></span>
        </button>
        <div className="auth-brand-copy">
          <span>Patient registration</span>
          <h1>Your health journey<br />starts here.</h1>
          <p>Create an account to book visits and keep your care information together.</p>
        </div>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <span className="section-kicker">Create account</span>
          <h2>Join Aurevia Health</h2>
          <p>Complete the details below to get started.</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="name">Full name
              <span className="auth-input"><input type="text" id="name" value={name} onChange={onNameChange} placeholder="Your full name" required /></span>
            </label>
            <label htmlFor="email">Email address
              <span className="auth-input"><input type="email" id="email" value={email} onChange={onEmailChange} placeholder="you@example.com" required /></span>
            </label>
            <label htmlFor="password">Password
              <span className="auth-input"><input type="password" id="password" value={password} onChange={onPasswordChange} placeholder="At least 8 characters" required /></span>
            </label>
            <button type="submit" className="auth-submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>
          <p className="auth-switch">Already have an account? <button type="button" onClick={() => navigate("/Login")}>Sign in</button></p>
        </div>
      </section>
    </main>
  )
}