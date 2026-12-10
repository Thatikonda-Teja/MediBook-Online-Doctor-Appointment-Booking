import { useState } from "react";
import AddInputValues from "./AddInputValues";
import { showError, showSuccess } from "../Toastify"
import { useNavigate } from "react-router-dom";
import { loginUser } from "../api";

export default function LogIn() {
    const [Email, setEmail] = useState('')
    const [Password, setPassword] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const onEmailChange = (event) => {
        const email = event.target.value;
        setEmail(email)
    }

    const onPasswordChange = (event) => {
        const password = event.target.value;
        setPassword(password)
    }
    async function onLogIn(event) {
        event.preventDefault();
        setIsSubmitting(true);
        try {
            const result = await loginUser({
                useremail: Email.trim().toLowerCase(),
                userpassword: Password,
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
            showError(error.message || "Unable to log in.");
        } finally {
            setIsSubmitting(false);
        }
    }
    return (
        <div className="login">
            <h1 className="text-2x1 md:text-4xl font-bold text-sky-800 mb-5 text-center p-4">Login</h1>
            <form onSubmit={onLogIn}>
                
                <AddInputValues textLabel="Enter Email" inputType="email" inputId="email" inputValue={Email} onInputChange={onEmailChange} />
                <AddInputValues textLabel="Enter Password" inputType="password" inputId="password" inputValue={Password} onInputChange={onPasswordChange} />
                <button type="submit" disabled={isSubmitting} className="text-xl md:text-2xl text-white rounded bg-sky-700 p-3 w-[100px] h-auto opacity-70">
                    {isSubmitting ? "Logging in..." : "Login"}
                </button>
            </form>
        </div>
    )
}