import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function AttemptDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    fetch(`/api/attempts/${id}/`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load attempt details");
        return res.json();
      })
      .then((data) => {
        setAttempt(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [id, token, navigate]);

  if (loading) return <div className="page-shell">Loading...</div>;
  if (error) return <div className="page-shell" style={{ color: "#f87171" }}>{error}</div>;
  if (!attempt) return null;

  const correctCount = attempt.answers?.filter((a) => a.is_correct).length || 0;
  const totalCount = attempt.answers?.length || 0;

  return (
    <div className="page-shell">
      {/* Header with Back Link */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <Link to="/dashboard" className="btn btn-ghost" style={{ marginBottom: 12 }}>
          ← Back to Dashboard
        </Link>
        <div className="heading" style={{ marginBottom: 6 }}>
          Attempt Review: {attempt.topic_title}
        </div>
        <div className="muted" style={{ marginBottom: 10 }}>
          {attempt.mode?.toUpperCase()} · {attempt.date}
        </div>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div className="badge" style={{ fontSize: 16, padding: "8px 16px" }}>
            Score: {attempt.score?.toFixed(2)}%
          </div>
          <div className="muted">
            {correctCount} correct out of {totalCount}
          </div>
        </div>
      </div>

      {/* Questions and Answers */}
      <div style={{ display: "grid", gap: 16 }}>
        {attempt.answers?.map((answer, idx) => {
          const correctOption = answer.options?.find((opt) => opt.is_correct);
          const selectedOption = answer.options?.find(
            (opt) => opt.text === answer.selected_option_text
          );

          return (
            <div key={answer.id} className="panel">
              {/* Question Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div className="card-title" style={{ marginBottom: 0 }}>
                  Question {idx + 1}
                </div>
                {answer.is_correct ? (
                  <span className="badge" style={{ background: "#22c55e" }}>
                    ✓ Correct
                  </span>
                ) : (
                  <span className="badge" style={{ background: "#f87171" }}>
                    ✗ Incorrect
                  </span>
                )}
              </div>

              {/* Passage (if exists) */}
              {answer.passage_content && (
                <div
                  className="panel"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    marginBottom: 14,
                    padding: 14,
                    border: "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  <div className="card-title" style={{ fontSize: 13, marginBottom: 8, opacity: 0.7 }}>
                    Reading Passage
                  </div>
                  <div className="muted" style={{ lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                    {answer.passage_content}
                  </div>
                </div>
              )}

              {/* Question Text */}
              <div style={{ marginBottom: 16, lineHeight: 1.6, fontSize: 15 }}>
                {answer.question_text}
              </div>

              {/* Options */}
              <div className="options" style={{ display: "grid", gap: 10 }}>
                {answer.options?.map((opt) => {
                  const isSelected = opt.text === answer.selected_option_text;
                  const isCorrect = opt.is_correct;

                  let style = {
                    padding: "12px 16px",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: "rgba(255,255,255,0.02)",
                  };

                  if (isSelected && isCorrect) {
                    // User selected the correct answer
                    style.background = "rgba(34, 197, 94, 0.15)";
                    style.border = "2px solid #22c55e";
                  } else if (isSelected && !isCorrect) {
                    // User selected wrong answer
                    style.background = "rgba(248, 113, 113, 0.15)";
                    style.border = "2px solid #f87171";
                  } else if (!isSelected && isCorrect) {
                    // Correct answer (not selected)
                    style.background = "rgba(34, 197, 94, 0.1)";
                    style.border = "2px solid #22c55e";
                  }

                  return (
                    <div key={opt.id} style={style}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ flex: 1 }}>
                          {opt.text}
                          {isSelected && (
                            <span style={{ marginLeft: 8, fontWeight: 600 }}>
                              (Your Answer)
                            </span>
                          )}
                          {isCorrect && (
                            <span style={{ marginLeft: 8, color: "#22c55e", fontWeight: 600 }}>
                              ✓ Correct Answer
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation */}
              {(correctOption?.explanation || selectedOption?.explanation) && (
                <div
                  className="panel"
                  style={{
                    marginTop: 16,
                    padding: 14,
                    background: "rgba(59, 130, 246, 0.1)",
                    border: "1px solid rgba(59, 130, 246, 0.3)",
                  }}
                >
                  <div className="card-title" style={{ fontSize: 13, marginBottom: 8 }}>
                    Explanation
                  </div>
                  <div className="muted" style={{ lineHeight: 1.6 }}>
                    {correctOption?.explanation || selectedOption?.explanation || "No explanation provided."}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="panel" style={{ marginTop: 20, textAlign: "center" }}>
        <Link to="/dashboard" className="btn btn-primary">
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
