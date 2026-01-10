import React, { useState } from "react";
import { useAuth } from "../auth/AuthContext";

export default function JsonUploadPage() {
  const { user, token } = useAuth();
  const [fileContent, setFileContent] = useState(null);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState("");

  if (!user?.is_staff) return <div className="page-shell">Admin access only.</div>;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        setFileContent(json);
        setPreview(JSON.stringify(json, null, 2));
        setMessage("");
      } catch {
        setMessage("Invalid JSON file");
        setFileContent(null);
        setPreview(null);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = async () => {
    if (!fileContent) return;
    const formData = new FormData();
    const blob = new Blob([JSON.stringify(fileContent)], { type: "application/json" });
    formData.append("file", blob, "upload.json");
    const res = await fetch("/api/admin/upload/", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      setMessage("Data imported successfully!");
      setFileContent(null);
      setPreview(null);
    } else {
      let errorMsg = "Failed to import data";
      try {
        const err = await res.json();
        if (err && err.detail) errorMsg += ": " + err.detail;
        else if (err && err.error) errorMsg += ": " + err.error;
      } catch (e) {
        // fallback: try to get text
        try {
          const errText = await res.text();
          if (errText) errorMsg += ": " + errText;
        } catch {}
      }
      setMessage(errorMsg);
    }
  };

  return (
    <div className="page-shell grid" style={{ gap: 16 }}>
      <div className="panel">
        <div className="heading" style={{ marginBottom: 6 }}>Upload Exam JSON</div>
        <div className="muted" style={{ marginBottom: 12 }}>Supports quick subsection uploads and full topic trees.</div>
        <pre className="panel" style={{ background: "rgba(255,255,255,0.02)", fontSize: 12, overflowX: "auto" }}>
{`{
  "topic": {"title": "Algebra", "description": "Basics"},
  "sections": [
    {
      "title": "Linear",
      "subsections": [
        {
          "title": "Lines",
          "questions": [
            {
              "text": "Slope of y = 2x?",
              "passage_text": "Optional reading block",
              "options": [
                {"text": "1", "is_correct": false, "explanation": "dy/dx = 2"},
                {"text": "2", "is_correct": true, "explanation": "Coefficient of x"}
              ]
            }
          ]
        }
      ]
    }
  ],
  "exam_config": {
    "title": "Algebra Exam",
    "parts": [
      {
        "title": "Part A",
        "duration_minutes": 20,
        "order": 1,
        "rules": [{"subsection_title": "Lines", "number_of_questions": 5}]
      }
    ]
  }
}

# Quick upload still works:
# {"subsection_id": 1, "questions": [...same as above...]}
`}
        </pre>
      </div>
      <div className="panel" style={{ display: "grid", gap: 12 }}>
        <input type="file" accept=".json" onChange={handleFileChange} className="input" />
        {preview && (
          <div className="panel" style={{ background: "rgba(255,255,255,0.02)", maxHeight: "60vh", overflow: "auto" }}>
            <div className="card-title">Preview</div>
            <pre style={{ fontSize: 12 }}>{preview}</pre>
            <button
              className="btn btn-primary"
              style={{ marginTop: 10 }}
              onClick={handleSubmit}
            >
              Submit to Database
            </button>
          </div>
        )}
        {message && <div style={{ color: message.startsWith('Failed') ? '#f87171' : '#22c55e' }}>{message}</div>}
      </div>
    </div>
  );
}
