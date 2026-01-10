import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function TopicPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState(null); // "exam" or "quiz"
  const [parts, setParts] = useState(null);
  const [activePart, setActivePart] = useState(0);
  const [examStage, setExamStage] = useState(null); // overview | intro | active | review | done
  const [introTimeLeft, setIntroTimeLeft] = useState(15);
  const [partTimeLeft, setPartTimeLeft] = useState(0);
  const [passageIndex, setPassageIndex] = useState(0);
  const [flagged, setFlagged] = useState({});
  const [answers, setAnswers] = useState({});
  const [attemptId, setAttemptId] = useState(null);
  const [result, setResult] = useState(null);
  const [focusQuestionId, setFocusQuestionId] = useState(null);
  const questionRefs = useRef({});

  useEffect(() => {
    fetch(`/api/topics/${id}/`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.json() : Promise.reject("Failed to load topic")))
      .then((data) => {
        setTopic(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.toString());
        setLoading(false);
      });
  }, [id, token]);

  const startExam = async () => {
    setMode("exam");
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/exams/generate-exam/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ topic_id: id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start exam");
      setAttemptId(data.attempt_id);
      setParts(data.parts);
      setActivePart(0);
      setPassageIndex(0);
      setAnswers({});
      setResult(null);
      setExamStage("overview");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = async (subsectionId) => {
    setMode("quiz");
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/exams/generate-quiz/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ subsection_id: subsectionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start quiz");
      setAttemptId(data.attempt_id);
      setParts(data.parts);
      setActivePart(0);
       setPassageIndex(0);
      setAnswers({});
      setResult(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId, optionId) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const toggleFlag = (questionId) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const submit = async () => {
    if (!attemptId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/exams/submit/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          attempt_id: attemptId,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submit failed");
      setResult(data);
      setExamStage("done");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const goFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      /* ignore */
    }
  };

  const startPart = async () => {
    await goFullscreen();
    const currentPart = parts?.[activePart];
    setExamStage("intro");
    setIntroTimeLeft(15);
    setPassageIndex(0);
    setPartTimeLeft(((currentPart?.duration_minutes) || 30) * 60);
  };

  const beginQuestions = () => {
    setExamStage("active");
  };

  const finishPart = () => {
    setExamStage("review");
  };

  const goNextPart = () => {
    const next = activePart + 1;
    if (next < (parts?.length || 0)) {
      setActivePart(next);
      setPassageIndex(0);
      setExamStage("intro");
      setIntroTimeLeft(15);
      const nextPart = parts?.[next];
      setPartTimeLeft(((nextPart?.duration_minutes) || 30) * 60);
    } else {
      submit();
    }
  };

  useEffect(() => {
    if (examStage !== "intro") return undefined;
    setIntroTimeLeft(15);
    const id = setInterval(() => {
      setIntroTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          setExamStage("active");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [examStage, activePart]);

  useEffect(() => {
    if (examStage !== "active") return undefined;
    const id = setInterval(() => {
      setPartTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          goNextPart();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [examStage, activePart]);

  useEffect(() => {
    if (examStage !== "done") return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, [examStage]);

  useEffect(() => {
    if (examStage !== "active" || !focusQuestionId) return;
    const el = questionRefs.current[focusQuestionId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setFocusQuestionId(null);
  }, [examStage, focusQuestionId]);

  useEffect(() => {
    questionRefs.current = {};
  }, [activePart]);

  if (loading) return <div className="page-shell">Loading...</div>;
  if (error) return <div className="page-shell" style={{ color: "#f87171" }}>{error}</div>;
  if (!topic) return null;
  if (parts) {
    if (mode === "quiz") {
      const part = parts[activePart];
      const quizBuckets = (() => {
        const bucketsMap = {};
        const order = [];
        part.questions.forEach((q) => {
          const pid = q.passage?.id ? `p-${q.passage.id}` : `np-${q.id}`;
          if (!bucketsMap[pid]) {
            bucketsMap[pid] = { passage: q.passage, questions: [] };
            order.push(pid);
          }
          bucketsMap[pid].questions.push(q);
        });
        return order.map((id) => bucketsMap[id]);
      })();

      const activeQuizBucket = quizBuckets[passageIndex] || { passage: null, questions: part.questions };
      const hasPassages = quizBuckets.some((b) => b.passage);

      const quizLayout = hasPassages ? (
        <div className="exam-container">
          {/* Quiz Header */}
          <div className="exam-header">
            <div className="exam-header-left">
              <div className="exam-header-title">Quiz — {topic.title}</div>
              <div className="exam-header-subtitle">Duration: {part.duration_minutes} min</div>
            </div>
            <div className="exam-header-right">
              <div className="badge">
                Passage {passageIndex + 1} / {quizBuckets.length}
              </div>
            </div>
          </div>

          {/* Split Content */}
          <div className="exam-content">
            {/* Left: Passage */}
            <div className="exam-split-panel">
              <div className="exam-panel-header">
                <div className="exam-panel-title">Reading Passage</div>
                <div className="exam-panel-controls">
                  <button 
                    className="btn btn-ghost" 
                    disabled={passageIndex === 0} 
                    onClick={() => setPassageIndex((p) => Math.max(0, p - 1))}
                    style={{ fontSize: 12, padding: '6px 12px' }}
                  >
                    ← Previous
                  </button>
                  <button 
                    className="btn btn-primary" 
                    disabled={passageIndex >= quizBuckets.length - 1} 
                    onClick={() => setPassageIndex((p) => Math.min(quizBuckets.length - 1, p + 1))}
                    style={{ fontSize: 12, padding: '6px 12px' }}
                  >
                    Next →
                  </button>
                </div>
              </div>
              <div className="exam-panel-content">
                {activeQuizBucket.passage?.content ? (
                  <div className="passage-content">
                    {activeQuizBucket.passage.content}
                  </div>
                ) : (
                  <div className="passage-placeholder">
                    No passage for these questions.
                  </div>
                )}
              </div>
            </div>

            {/* Right: Questions */}
            <div className="exam-split-panel">
              <div className="exam-panel-header">
                <div className="exam-panel-title">
                  Questions ({activeQuizBucket.questions.length})
                </div>
              </div>
              <div className="exam-panel-content">
                <div className="questions-container">
                  {activeQuizBucket.questions.map((q, idx) => (
                    <div key={q.id} className="question-card">
                      <div className="card-title" style={{ marginBottom: 10 }}>
                        Question {idx + 1}
                      </div>
                      <div style={{ marginBottom: 12, lineHeight: 1.6 }}>
                        {q.text}
                      </div>
                      <div className="options">
                        {q.options.map((opt) => (
                          <label key={opt.id}>
                            <input
                              type="radio"
                              name={`q_${q.id}`}
                              value={opt.id}
                              checked={answers[q.id] === opt.id}
                              onChange={() => handleAnswer(q.id, opt.id)}
                            />
                            <span>{opt.text}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Quiz Footer */}
          <div className="exam-footer">
            <div className="exam-footer-info">
              {result ? (
                <span style={{ color: "#22c55e", fontWeight: 700 }}>
                  Score: {result.score?.toFixed(2)}% ({result.correct}/{result.total})
                </span>
              ) : (
                <span>Complete all questions and submit when ready.</span>
              )}
            </div>
            <div className="exam-footer-actions">
              <button className="btn btn-primary" onClick={submit}>
                Submit Quiz
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="exam-container">
          {/* Quiz Header */}
          <div className="exam-header">
            <div className="exam-header-left">
              <div className="exam-header-title">Quiz — {topic.title}</div>
              <div className="exam-header-subtitle">Duration: {part.duration_minutes} min</div>
            </div>
          </div>

          {/* Single Panel for Questions (no passage) */}
          <div className="exam-content">
            <div className="exam-split-panel" style={{ borderRight: 'none' }}>
              <div className="exam-panel-header">
                <div className="exam-panel-title">
                  Questions ({part.questions.length})
                </div>
              </div>
              <div className="exam-panel-content">
                <div className="questions-container">
                  {part.questions.map((q, idx) => (
                    <div key={q.id} className="question-card">
                      <div className="card-title" style={{ marginBottom: 10 }}>
                        Question {idx + 1}
                      </div>
                      <div style={{ marginBottom: 12, lineHeight: 1.6 }}>
                        {q.text}
                      </div>
                      <div className="options">
                        {q.options.map((opt) => (
                          <label key={opt.id}>
                            <input
                              type="radio"
                              name={`q_${q.id}`}
                              value={opt.id}
                              checked={answers[q.id] === opt.id}
                              onChange={() => handleAnswer(q.id, opt.id)}
                            />
                            <span>{opt.text}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Quiz Footer */}
          <div className="exam-footer">
            <div className="exam-footer-info">
              {result ? (
                <span style={{ color: "#22c55e", fontWeight: 700 }}>
                  Score: {result.score?.toFixed(2)}% ({result.correct}/{result.total})
                </span>
              ) : (
                <span>Complete all questions and submit when ready.</span>
              )}
            </div>
            <div className="exam-footer-actions">
              <button className="btn btn-primary" onClick={submit}>
                Submit Quiz
              </button>
            </div>
          </div>
        </div>
      );

      return quizLayout;
    }

    const currentPart = parts[activePart];

    const passageBucketsData = (() => {
      if (!currentPart) return { buckets: [], questionToBucket: {} };
      const buckets = [];
      const questionToBucket = {};
      const passageIndexMap = {};

      currentPart.questions.forEach((q) => {
        if (q.passage?.id) {
          const pid = q.passage.id;
          if (passageIndexMap[pid] === undefined) {
            passageIndexMap[pid] = buckets.length;
            buckets.push({ passage: q.passage, questions: [] });
          }
          const idx = passageIndexMap[pid];
          buckets[idx].questions.push(q);
          questionToBucket[q.id] = idx;
        } else {
          const idx = buckets.length;
          buckets.push({ passage: null, questions: [q] });
          questionToBucket[q.id] = idx;
        }
      });

      return { buckets, questionToBucket };
    })();

    const passageBuckets = passageBucketsData.buckets;
    const questionToBucket = passageBucketsData.questionToBucket;

    const activeBucket = passageBuckets[passageIndex] || { passage: null, questions: [] };
    const answeredCount = currentPart?.questions?.filter((q) => answers[q.id]).length || 0;

    const formatTime = (secs) => {
      const m = Math.floor(secs / 60).toString().padStart(2, "0");
      const s = Math.floor(secs % 60).toString().padStart(2, "0");
      return `${m}:${s}`;
    };

    const renderOverview = () => (
      <div className="page-shell" style={{ display: "grid", gap: 12 }}>
        <div className="panel">
          <div className="heading">{topic.title || "Exam"} — STEP</div>
          <div className="muted" style={{ marginBottom: 10 }}>{topic.description || "Standardized Test of English Proficiency"}</div>
          <div className="muted" style={{ marginBottom: 8 }}>Parts: {parts.length}</div>
          <ul className="muted" style={{ marginLeft: 16, display: "grid", gap: 4 }}>
            <li>Timed, part-based exam. You move forward only.</li>
            <li>Starts in full-screen. Keep it open to avoid exit warnings.</li>
            <li>After each part, review your questions, then proceed.</li>
            <li>If time expires, the part auto-closes and moves on.</li>
          </ul>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={startPart}>Start Exam</button>
        </div>
        <div className="grid" style={{ gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(240px,1fr))" }}>
          {parts.map((p, idx) => (
            <div key={idx} className="panel" style={{ display: "grid", gap: 6 }}>
              <div className="card-title">Part {idx + 1}: {p.part_title || p.title}</div>
              <div className="muted">Duration: {p.duration_minutes} min</div>
              {p.part_description && <div className="muted">{p.part_description}</div>}
              <div className="muted" style={{ fontSize: 12 }}>Questions: {p.questions?.length || 0}</div>
            </div>
          ))}
        </div>
      </div>
    );

    const renderIntro = () => (
      <div className="page-shell" style={{ display: "grid", gap: 12 }}>
        <div className="panel" style={{ display: "grid", gap: 8 }}>
          <div className="heading">Part {activePart + 1}</div>
          <div className="muted">{currentPart.part_description || "Get ready. This part starts soon."}</div>
          <div className="muted">Duration: {currentPart.duration_minutes} min</div>
          <div className="muted">Questions: {currentPart.questions?.length || 0}</div>
          <div className="badge" style={{ width: "fit-content" }}>Starting in {introTimeLeft}s</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-primary" onClick={beginQuestions}>Next (start now)</button>
          </div>
        </div>
      </div>
    );

    const renderActive = () => (
      <div className="exam-container">
        {/* Fixed Top Header */}
        <div className="exam-header">
          <div className="exam-header-left">
            <div className="exam-header-title">Part {activePart + 1} of {parts.length}</div>
            <div className="exam-header-subtitle">{currentPart.part_description}</div>
          </div>
          <div className="exam-header-right">
            <div className="muted" style={{ fontSize: 13 }}>
              {answeredCount} / {currentPart.questions.length} answered
            </div>
            <div className={`exam-timer ${partTimeLeft < 60 ? 'warning' : ''}`}>
              ⏱ {formatTime(partTimeLeft)}
            </div>
          </div>
        </div>

        {/* Split-Screen Content */}
        <div className="exam-content">
          {/* Left Panel: Passage */}
          <div className="exam-split-panel">
            <div className="exam-panel-header">
              <div className="exam-panel-title">
                Passage {passageIndex + 1} of {passageBuckets.length || 1}
              </div>
              <div className="exam-panel-controls">
                <button 
                  className="btn btn-ghost" 
                  disabled={passageIndex === 0} 
                  onClick={() => setPassageIndex((p) => Math.max(0, p - 1))}
                  style={{ fontSize: 12, padding: '6px 12px' }}
                >
                  ← Previous
                </button>
                <button 
                  className="btn btn-ghost" 
                  disabled={passageIndex >= passageBuckets.length - 1} 
                  onClick={() => setPassageIndex((p) => Math.min(passageBuckets.length - 1, p + 1))}
                  style={{ fontSize: 12, padding: '6px 12px' }}
                >
                  Next →
                </button>
              </div>
            </div>
            <div className="exam-panel-content">
              {activeBucket.passage?.content ? (
                <div className="passage-content">
                  {activeBucket.passage.content}
                </div>
              ) : (
                <div className="passage-placeholder">
                  No passage for these questions.
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Questions */}
          <div className="exam-split-panel">
            <div className="exam-panel-header">
              <div className="exam-panel-title">
                Questions ({activeBucket.questions.length})
              </div>
            </div>
            <div className="exam-panel-content">
              <div className="questions-container">
                {activeBucket.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="question-card"
                    ref={(el) => {
                      if (el) questionRefs.current[q.id] = el;
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div className="card-title" style={{ marginBottom: 0 }}>
                        Question {idx + 1}
                      </div>
                      <button 
                        className="btn btn-ghost" 
                        type="button" 
                        onClick={() => toggleFlag(q.id)}
                        style={{ fontSize: 12, padding: '4px 10px' }}
                      >
                        {flagged[q.id] ? "🚩 Flagged" : "⚐ Flag"}
                      </button>
                    </div>
                    <div style={{ marginBottom: 12, lineHeight: 1.6 }}>
                      {q.text}
                    </div>
                    <div className="options">
                      {q.options.map((opt) => (
                        <label key={opt.id}>
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            value={opt.id}
                            checked={answers[q.id] === opt.id}
                            onChange={() => handleAnswer(q.id, opt.id)}
                          />
                          <span>{opt.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Fixed Bottom Footer */}
        <div className="exam-footer">
          <div className="exam-footer-info">
            You cannot go back to previous parts. Review your answers before finishing.
          </div>
          <div className="exam-footer-actions">
            <button className="btn btn-ghost" onClick={finishPart}>
              Review Answers
            </button>
            <button className="btn btn-primary" onClick={finishPart}>
              Finish Part →
            </button>
          </div>
        </div>
      </div>
    );

    const renderReview = () => (
      <div className="page-shell" style={{ display: "grid", gap: 12 }}>
        <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div className="heading">Review — Part {activePart + 1}</div>
            <div className="muted">Check unanswered or flagged items.</div>
          </div>
          <div className="badge">Answers: {answeredCount}/{currentPart.questions.length}</div>
        </div>
        <div className="panel" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {currentPart.questions.map((q, idx) => {
            const ans = answers[q.id];
            const isFlag = flagged[q.id];
            const color = ans ? (isFlag ? "#f59e0b" : "#22c55e") : "#f87171";
            return (
              <button
                key={q.id}
                className="btn"
                style={{ background: "rgba(255,255,255,0.06)", border: `1px solid ${color}`, color }}
                onClick={() => {
                  const targetBucket = questionToBucket[q.id] ?? 0;
                  setPassageIndex(targetBucket);
                  setFocusQuestionId(q.id);
                  setExamStage("active");
                }}
              >
                Q{idx + 1} {isFlag ? "⚑" : ""}
              </button>
            );
          })}
        </div>
        <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="muted">Once you proceed you cannot return to this part.</div>
          <button className="btn btn-primary" onClick={goNextPart}>{activePart === parts.length - 1 ? "Submit Exam" : "Next Part"}</button>
        </div>
      </div>
    );

    const renderDone = () => (
      <div className="page-shell" style={{ display: "grid", gap: 12 }}>
        <div className="panel">
          <div className="heading">Exam Complete</div>
          {result ? (
            <div className="grid" style={{ gap: 8 }}>
              <div className="muted">Score: {result.score?.toFixed(2)}% ({result.correct}/{result.total})</div>
              <div className="muted">Pass/Fail: {result.score >= 60 ? "Pass" : "Not passed"} (using 60% threshold)</div>
              <div className="muted">Detailed section/topic breakdown will appear here when provided by the backend.</div>
            </div>
          ) : (
            <div className="muted">Submitting...</div>
          )}
        </div>
      </div>
    );

    if (!currentPart) return <div className="page-shell">Loading part data...</div>;
    
    if (examStage === "overview") return renderOverview();
    if (examStage === "intro") return renderIntro();
    if (examStage === "active") return renderActive();
    if (examStage === "review") return renderReview();
    if (examStage === "done") return renderDone();
  }

  return (
    <div className="page-shell grid" style={{ gap: 16 }}>
      <div className="panel">
        <div className="heading" style={{ marginBottom: 6 }}>{topic.title}</div>
        <div className="muted" style={{ marginBottom: 14 }}>{topic.description}</div>
        <button className="btn btn-primary" onClick={startExam} style={{ marginRight: 10 }}>Start Full Exam</button>
      </div>
      <div className="grid grid-2">
        {topic.sections?.map((section) => (
          <div key={section.id} className="panel">
            <div className="card-title" style={{ marginBottom: 6 }}>{section.title}</div>
            <div className="muted" style={{ marginBottom: 10 }}>{section.description}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {section.subsections?.map((sub) => (
                <button
                  key={sub.id}
                  className="btn btn-ghost"
                  onClick={() => startQuiz(sub.id)}
                >
                  Quiz: {sub.title}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
