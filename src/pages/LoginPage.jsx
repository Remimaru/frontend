import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login, API_BASE } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_BASE}/auth/token/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Invalid credentials");
      }
      const data = await res.json();
      const userRes = await fetch(`${API_BASE}/auth/user/`, {
        headers: { Authorization: `Bearer ${data.access}` },
      });
      if (!userRes.ok) throw new Error("Could not load user");
      const user = await userRes.json();
      login(data.access, user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-shell" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "90vh" }}>
      <form onSubmit={handleSubmit} className="panel" style={{ width: 360 }}>
        <div className="heading">Login</div>
        <p className="muted" style={{ marginBottom: 16 }}>Access your dashboard and exams.</p>
        {error && <div style={{ color: "#f87171", marginBottom: 12 }}>{error}</div>}
        <input
          className="input"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{ marginBottom: 10 }}
        />
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ marginBottom: 16 }}
        />
        <button className="btn btn-primary" type="submit" style={{ width: "100%" }}>
          Login
        </button>
        <div style={{ marginTop: 12, textAlign: "center" }}>
          <span className="muted">No account?</span> <Link to="/register">Register</Link>
        </div>
      </form>
    </div>
  );
}
