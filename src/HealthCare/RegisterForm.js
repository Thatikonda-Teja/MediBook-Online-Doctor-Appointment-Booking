import './Style.css'
import { useState } from "react";
import { showError, showSuccess } from '../Toastify';
import AddInputValues from "./AddInputValues";
import { useNavigate } from 'react-router-dom';
import { registerPatient } from "../api";

export default function RegisterForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();
  const onNameChange = (event) => {
    const name = event.target.value;
    setName(name)
  }

  const onEmailChange = (event) => {
    const email = event.target.value;
    setEmail(email)
  }

  const onPasswordChange = (event) => {
    const password = event.target.value;
    setPassword(password)
  }

  // Simple email regex
  function validateEmail(email) {
    return /\S+@\S+\.\S+/.test(email);
  }

  // Password: at least 8 characters, including letters and numbers.
  const validatePassword = (password) =>
    password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);

  const handleSubmit = async (e) => {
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
      showError(error.message || "Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="form">
      <h1 className="text-2x1 md:text-4xl font-bold text-sky-800 mb-4 text-center p-2">User Registration</h1>
      <form onSubmit={handleSubmit}>
        <AddInputValues textLabel="Enter Name" inputType="text" inputId="name" inputValue={name} onInputChange={onNameChange} />
        <AddInputValues textLabel="Enter Email" inputType="email" inputId="email" inputValue={email} onInputChange={onEmailChange} />
        <AddInputValues textLabel="Enter Password" inputType="password" inputId="password" inputValue={password} onInputChange={onPasswordChange} />

        <button type="submit" disabled={isSubmitting} className="text-xl md:text-2xl text-white rounded bg-sky-700 p-2 w-[150px] h-auto opacity-70">
          {isSubmitting ? "Registering..." : "Register"}
        </button>
      </form>
    </div>
  )
}