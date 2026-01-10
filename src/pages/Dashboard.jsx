import React, { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useNavigate, Link } from "react-router-dom";

export default function Dashboard() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    setLoading(true);
    Promise.all([
      fetch("/api/topics/", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then((res) => (res.ok ? res.json() : Promise.reject("Failed to load topics"))),
      fetch("/api/attempts/", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then((res) => (res.ok ? res.json() : Promise.reject("Failed to load results"))),
    ])
      .then(([topicsData, resultsData]) => {
        setTopics(topicsData);
        setResults(resultsData);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.toString());
        setLoading(false);
      });
  }, [user, token, navigate]);

  if (!user) {
    navigate("/login");
    return null;
  }

  return (
    <div className="page-shell">
      <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div>
          <div className="heading" style={{ marginBottom: 4 }}>Welcome, {user.username}</div>
          <div className="muted">Browse topics and track your scores.</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {(user?.is_staff || user?.is_superuser || user?.is_admin) && <Link className="btn btn-ghost" to="/admin">Admin</Link>}
          <button className="btn btn-ghost" onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="panel">
          <div className="card-title">Topics</div>
          <div className="muted" style={{ marginBottom: 10 }}>Choose a topic to start an exam or quiz.</div>
          {loading && <p className="muted">Loading topics...</p>}
          {error && <p style={{ color: "#f87171" }}>{error}</p>}
          <ul className="list" style={{ display: "grid", gap: 8 }}>
            {topics.map((topic) => (
              <li key={topic.id} className="question-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div className="card-title" style={{ marginBottom: 4 }}>{topic.title}</div>
                    <div className="card-subtext">{topic.description}</div>
                  </div>
                  <Link className="btn btn-primary" to={`/topics/${topic.id}`}>Open</Link>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <div className="card-title">Your Results</div>
          <div className="muted" style={{ marginBottom: 10 }}>Latest attempts</div>
          <ul className="list" style={{ display: "grid", gap: 8 }}>
            {results.map((r) => (
              <li key={r.id} className="question-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Link to={`/attempts/${r.id}`} style={{ flex: 1, textDecoration: "none", color: "inherit" }}>
                  <div>
                    <div className="card-title" style={{ marginBottom: 4 }}>{r.topic_title}</div>
                    <div className="card-subtext">{r.mode?.toUpperCase()} · {r.date}</div>
                  </div>
                </Link>
                <Link to={`/attempts/${r.id}`} style={{ textDecoration: "none" }}>
                  <span className="badge" style={{ color: r.score >= 50 ? "#22c55e" : "#f87171" }}>{(r.score || 0).toFixed(2)}%</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
