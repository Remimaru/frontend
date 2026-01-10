import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const { API_BASE } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    try {
      const res = await fetch(`${API_BASE}/auth/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // CHANGED: Explicitly sending is_student to satisfy backend serializer
        body: JSON.stringify({ 
            username, 
            email, 
            password,
            is_student: true 
        }),
      });
      
      let payload = null;
      try {
        payload = await res.json();
      } catch (e) {
        payload = null;
      }

      if (!res.ok) {
        // IMPROVED: Extract Django error details properly
        let errorMsg = "Registration failed";
        if (payload) {
            // Django DRF returns errors like { "email": ["Enter a valid email."], "password": ["Too short."] }
            // We want to flatten this into a single readable string.
            const messages = Object.entries(payload).map(([key, msgs]) => {
                const msgText = Array.isArray(msgs) ? msgs.join(" ") : msgs;
                return `${key}: ${msgText}`;
            });
            errorMsg = messages.join(" | ");
        } else {
            errorMsg = await res.text();
        }
        throw new Error(errorMsg);
      }
      
      setSuccess(true);
      setTimeout(() => navigate("/login"), 1800);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-shell" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "90vh" }}>
      <form onSubmit={handleSubmit} className="panel" style={{ width: 360 }}>
        <div className="heading">Register</div>
        <p className="muted" style={{ marginBottom: 16 }}>Create your learner account.</p>
        {error && <div style={{ color: "#f87171", marginBottom: 12, fontSize: "0.9em", backgroundColor: "#fef2f2", padding: "8px", borderRadius: "4px" }}>{error}</div>}
        {success && (
          <div style={{ color: "#22c55e", marginBottom: 12 }}>
            Registration successful! Check your email for the verification link.
          </div>
        )}
        <input
          className="input"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{ marginBottom: 10 }}
        />
        <input
          className="input"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
          Register
        </button>
        <div style={{ marginTop: 12, textAlign: "center" }}>
          <span className="muted">Already have an account?</span> <Link to="/login">Login</Link>
        </div>
        <div style={{ marginTop: 8, textAlign: "center" }}>
          <span className="muted">Have a code?</span>{" "}
          <Link to={`/verify?username=${encodeURIComponent(username || "")}`}>Verify account</Link>
        </div>
      </form>
    </div>
  );
}