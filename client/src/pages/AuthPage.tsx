import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../api";
import { useAppDispatch } from "../hooks";
import { setToken } from "../features/authSlice";
import type { LoginResponse } from "../types";

interface Props {
  mode: "login" | "register";
}

export default function AuthPage({ mode }: Props) {
  const isRegister = mode === "register";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    try {
      if (isRegister) {
        await api("/auth/register", { method: "POST", body: { email, password } });
      }
      const { token } = await api<LoginResponse>("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      dispatch(setToken(token));
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="auth">
      <form onSubmit={handleSubmit}>
        <h2>{isRegister ? "Create account" : "Log in"}</h2>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="error">{error}</p>}
        <button type="submit">{isRegister ? "Register" : "Log in"}</button>
        <p>
          {isRegister ? (
            <Link to="/login">Already have an account?</Link>
          ) : (
            <Link to="/register">Need an account?</Link>
          )}
        </p>
      </form>
    </div>
  );
}