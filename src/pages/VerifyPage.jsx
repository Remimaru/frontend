import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function VerifyPage() {
  const { API_BASE } = useAuth();
  const [params] = useSearchParams();
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const prefillUser = params.get("username") || params.get("email") || "";
    const prefillCode = params.get("code") || "";
    if (prefillUser) setUsername(prefillUser);
    if (prefillCode) setCode(prefillCode);
  }, [params]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/verify/check/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, code }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || payload.detail || "Verification failed");
      }
      setMessage("Account verified! You can log in now.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "90vh" }}>
      <form onSubmit={handleVerify} className="panel" style={{ width: 360 }}>
        <div className="heading">Verify Account</div>
        <p className="muted" style={{ marginBottom: 16 }}>
          Enter the code sent to your email. If you clicked the link, fields may already be filled.
        </p>
        {error && <div style={{ color: "#f87171", marginBottom: 12 }}>{error}</div>}
        {message && <div style={{ color: "#22c55e", marginBottom: 12 }}>{message}</div>}
        <input
          className="input"
          placeholder="Username or email"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{ marginBottom: 10 }}
        />
        <input
          className="input"
          placeholder="Verification code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          style={{ marginBottom: 16 }}
        />
        <button className="btn btn-primary" type="submit" style={{ width: "100%" }} disabled={loading}>
          {loading ? "Verifying..." : "Verify"}
        </button>
        <div style={{ marginTop: 12, textAlign: "center" }}>
          <Link to="/login">Back to login</Link>
        </div>
      </form>
    </div>
  );
}
