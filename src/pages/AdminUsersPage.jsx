import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function AdminUsersPage() {
  const { token, user, API_BASE } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState({ username: "", email: "", is_active: true, is_verified: false, is_staff: false, is_admin: false, is_superuser: false, is_student: true });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" }), [token]);

  useEffect(() => {
    if (!user || !(user.is_staff || user.is_superuser || user.is_admin)) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  const loadUsers = async () => {
    setError("");
    try {
      const res = await fetch(`${API_BASE}/admin/users/`, { headers: authHeaders });
      if (!res.ok) throw new Error("Failed to load users");
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (token) {
      loadUsers();
    }
  }, [token]);

  const pickUser = (u) => {
    setSelectedId(u.id);
    setForm({
      username: u.username || "",
      email: u.email || "",
      is_active: u.is_active,
      is_verified: u.is_verified,
      is_staff: u.is_staff,
      is_admin: u.is_admin,
      is_superuser: u.is_superuser,
      is_student: u.is_student,
      resend_verification: false,
    });
    setMessage("");
    setError("");
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    setMessage("");
    setError("");
    const payload = { user_id: selectedId, ...form };
    try {
      const res = await fetch(`${API_BASE}/admin/users/update/`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Update failed");
      }
      setMessage("User updated");
      setForm((prev) => ({ ...prev, resend_verification: false }));
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = users.filter((u) =>
    !filter
      ? true
      : (u.username || "").toLowerCase().includes(filter.toLowerCase()) || (u.email || "").toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="page-shell" style={{ padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div className="heading">Admin · Users</div>
        <Link to="/admin" className="btn">Back to Admin Panel</Link>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, alignItems: "start" }}>
        <div className="panel">
          <div style={{ marginBottom: 8, display: "flex", gap: 8 }}>
            <input
              className="input"
              placeholder="Search username or email"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn" type="button" onClick={loadUsers}>Reload</button>
          </div>
          <div style={{ maxHeight: 520, overflow: "auto" }}>
            {filtered.map((u) => (
              <div
                key={u.id}
                onClick={() => pickUser(u)}
                style={{ padding: 10, border: "1px solid #e5e7eb", borderRadius: 8, marginBottom: 8, cursor: "pointer", background: selectedId === u.id ? "#eef2ff" : "white" }}
              >
                <div style={{ fontWeight: 600 }}>{u.username || "(no username)"}</div>
                <div className="muted" style={{ fontSize: 12 }}>{u.email || "(no email)"}</div>
                <div style={{ display: "flex", gap: 8, marginTop: 4, fontSize: 12 }}>
                  {u.is_verified ? <span style={{ color: "#16a34a" }}>Verified</span> : <span style={{ color: "#f97316" }}>Unverified</span>}
                  {u.is_active ? <span>Active</span> : <span style={{ color: "#f87171" }}>Inactive</span>}
                  {(u.is_staff || u.is_superuser || u.is_admin) && <span style={{ color: "#2563eb" }}>Staff</span>}
                </div>
              </div>
            ))}
            {!filtered.length && <div className="muted">No users found</div>}
          </div>
        </div>
        <form className="panel" onSubmit={handleUpdate}>
          <div className="heading">Edit user</div>
          {error && <div style={{ color: "#f87171", marginBottom: 12 }}>{error}</div>}
          {message && <div style={{ color: "#22c55e", marginBottom: 12 }}>{message}</div>}
          {!selectedId && <div className="muted">Select a user on the left.</div>}
          {selectedId && (
            <>
              <input
                className="input"
                placeholder="Username"
                value={form.username}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                style={{ marginBottom: 10 }}
              />
              <input
                className="input"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                style={{ marginBottom: 10 }}
              />
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} /> Active
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <input type="checkbox" checked={!!form.is_verified} onChange={(e) => setForm((f) => ({ ...f, is_verified: e.target.checked }))} /> Verified
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <input type="checkbox" checked={!!form.is_student} onChange={(e) => setForm((f) => ({ ...f, is_student: e.target.checked }))} /> Student
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <input type="checkbox" checked={!!form.is_staff} onChange={(e) => setForm((f) => ({ ...f, is_staff: e.target.checked }))} /> Staff
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <input type="checkbox" checked={!!form.is_admin} onChange={(e) => setForm((f) => ({ ...f, is_admin: e.target.checked }))} /> Admin
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <input type="checkbox" checked={!!form.resend_verification} onChange={(e) => setForm((f) => ({ ...f, resend_verification: e.target.checked }))} /> Resend verification email
              </label>
              <button className="btn btn-primary" type="submit" disabled={!selectedId}>Save changes</button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
