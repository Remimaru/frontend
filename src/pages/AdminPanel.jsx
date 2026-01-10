import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const defaultOptions = [
  { text: "", explanation: "", is_correct: false },
  { text: "", explanation: "", is_correct: false },
  { text: "", explanation: "", is_correct: false },
  { text: "", explanation: "", is_correct: false },
];

const normalizeParts = (items = []) =>
  items.map((p) => ({
    ...p,
    config_id: p.config_id || (typeof p.config === "object" ? p.config?.id : p.config),
    rules: (p.rules || []).map((r) => ({
      ...r,
      part_id: r.part_id || (typeof r.part === "object" ? r.part?.id : r.part || p.id),
      subsection_id: r.subsection_id || (r.subsection && r.subsection.id ? r.subsection.id : r.subsection),
    })),
  }));

export default function AdminPanel() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [topics, setTopics] = useState([]);
  const [sections, setSections] = useState([]);
  const [subsections, setSubsections] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [parts, setParts] = useState([]);

  const [topicTitle, setTopicTitle] = useState("");
  const [topicDescription, setTopicDescription] = useState("");
  const [sectionTitle, setSectionTitle] = useState("");
  const [sectionTopicId, setSectionTopicId] = useState("");
  const [subTitle, setSubTitle] = useState("");
  const [subsectionParentSectionId, setSubsectionParentSectionId] = useState("");
  const [questionSubsectionId, setQuestionSubsectionId] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [passageText, setPassageText] = useState("");
  const [options, setOptions] = useState(defaultOptions);
  const [message, setMessage] = useState("");

  const [configTopicId, setConfigTopicId] = useState("");
  const [configTitle, setConfigTitle] = useState("");
  const [configId, setConfigId] = useState("");
  const [partTitle, setPartTitle] = useState("");
  const [partDescription, setPartDescription] = useState("");
  const [partDuration, setPartDuration] = useState(30);
  const [partOrder, setPartOrder] = useState(1);
  const [partId, setPartId] = useState("");
  const [ruleSubsectionId, setRuleSubsectionId] = useState("");
  const [ruleCount, setRuleCount] = useState(5);

  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedSubsectionId, setSelectedSubsectionId] = useState("");
  const [subsectionQuestions, setSubsectionQuestions] = useState([]);
  const [questionEdits, setQuestionEdits] = useState({});
  const [newQuestion, setNewQuestion] = useState({ text: "", passage_text: "", options: defaultOptions.map((o) => ({ ...o })) });

  const idValue = (val) => (typeof val === "object" && val !== null ? val.id : val);
  const filteredSections = useMemo(
    () => sections.filter((s) => !selectedTopicId || idValue(s.topic) === Number(selectedTopicId)),
    [sections, selectedTopicId]
  );
  const filteredSubsections = useMemo(
    () => subsections.filter((s) => !selectedSectionId || idValue(s.section) === Number(selectedSectionId)),
    [subsections, selectedSectionId]
  );

  const [structurePreview, setStructurePreview] = useState(null);
  const [structureMessage, setStructureMessage] = useState("");
  const [questionsPreview, setQuestionsPreview] = useState(null);
  const [questionsMessage, setQuestionsMessage] = useState("");
  const [examPreview, setExamPreview] = useState(null);
  const [examMessage, setExamMessage] = useState("");

  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" }), [token]);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    const isAdmin = user.is_staff || user.is_superuser || user.is_admin;
    if (!isAdmin) {
      navigate("/dashboard");
      return;
    }
  }, [user, navigate]);

  useEffect(() => {
    if (selectedTopicId && !topics.some((t) => String(t.id) === String(selectedTopicId))) {
      setSelectedTopicId("");
      setSelectedSectionId("");
      setSelectedSubsectionId("");
    }
  }, [topics, selectedTopicId]);

  useEffect(() => {
    if (selectedSectionId && !sections.some((s) => String(s.id) === String(selectedSectionId))) {
      setSelectedSectionId("");
      setSelectedSubsectionId("");
    }
  }, [sections, selectedSectionId]);

  useEffect(() => {
    if (selectedSubsectionId && !subsections.some((s) => String(s.id) === String(selectedSubsectionId))) {
      setSelectedSubsectionId("");
      setSubsectionQuestions([]);
      setQuestionEdits({});
    }
  }, [subsections, selectedSubsectionId]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const authGet = (url) => fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        const [topicRes, sectionRes, subRes, configRes, partRes] = await Promise.all([
          fetch("/api/topics/"),
          fetch("/api/sections/"),
          fetch("/api/subsections/"),
          authGet("/api/exam-configs/"),
          authGet("/api/exam-parts/"),
        ]);

        if (!topicRes.ok || !sectionRes.ok || !subRes.ok || !configRes.ok || !partRes.ok) {
          setMessage("Failed to load data (check backend logs)");
          return;
        }

        setTopics(await topicRes.json());
        setSections(await sectionRes.json());
        setSubsections(await subRes.json());
        setConfigs(await configRes.json());
        setParts(normalizeParts(await partRes.json()));
      } catch (err) {
        console.error("Load data error", err);
        setMessage("Failed to load data");
      }
    };
    if (token) {
      loadData();
    }
  }, [token]);

  useEffect(() => {
    if (selectedSubsectionId) {
      fetchQuestionsForSubsection(selectedSubsectionId);
    } else {
      setSubsectionQuestions([]);
      setQuestionEdits({});
    }
  }, [selectedSubsectionId]);

  const reloadExamData = async () => {
    const authGet = (url) => fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const [configRes, partRes] = await Promise.all([
      authGet("/api/exam-configs/"),
      authGet("/api/exam-parts/"),
    ]);
    setConfigs(await configRes.json());
    setParts(normalizeParts(await partRes.json()));
  };

  const reloadStructureData = async () => {
    const [topicRes, sectionRes, subRes] = await Promise.all([
      fetch("/api/topics/"),
      fetch("/api/sections/"),
      fetch("/api/subsections/"),
    ]);
    setTopics(await topicRes.json());
    setSections(await sectionRes.json());
    setSubsections(await subRes.json());
  };

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    setMessage("");
    const res = await fetch("/api/topics/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ title: topicTitle, description: topicDescription }),
    });
    if (res.ok) {
      setMessage("Topic created");
      setTopicTitle("");
      setTopicDescription("");
      await reloadStructureData();
    } else {
      setMessage("Failed to create topic");
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/sections/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ title: sectionTitle, topic: sectionTopicId }),
    });
    if (res.ok) {
      setMessage("Section created");
      setSectionTitle("");
      await reloadStructureData();
    } else {
      setMessage("Failed to create section");
    }
  };

  const handleCreateSubsection = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/subsections/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ title: subTitle, section: subsectionParentSectionId }),
    });
    if (res.ok) {
      setMessage("Subsection created");
      setSubTitle("");
      setSubsectionParentSectionId("");
      await reloadStructureData();
    } else {
      setMessage("Failed to create subsection");
    }
  };

  const handleOptionChange = (idx, field, value) => {
    setOptions((prev) => prev.map((opt, i) => (i === idx ? { ...opt, [field]: value } : opt)));
  };

  const handleQuestionCreate = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/questions/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        text: questionText,
        subsection: questionSubsectionId,
        passage_text: passageText || undefined,
        options,
      }),
    });
    if (res.ok) {
      setMessage("Question created");
      setQuestionText("");
      setPassageText("");
      setQuestionSubsectionId("");
      setOptions(defaultOptions);
    } else {
      setMessage("Failed to create question");
    }
  };

  const handleConfigCreate = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/exam-configs/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ topic_id: configTopicId, title: configTitle || "Exam", is_active: true }),
    });
    if (res.ok) {
      setMessage("Exam config created");
      setConfigTitle("");
      setConfigs(await (await fetch("/api/exam-configs/")).json());
    } else {
      setMessage("Failed to create exam config");
    }
  };

  const handlePartCreate = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/exam-parts/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        config_id: configId,
        title: partTitle,
        description: partDescription,
        duration_minutes: Number(partDuration),
        order: Number(partOrder),
      }),
    });
    if (res.ok) {
      setMessage("Part created");
      setPartDescription("");
      await reloadExamData();
    } else {
      setMessage("Failed to create part");
    }
  };

  const handleRuleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/exam-rules/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        part_id: partId,
        subsection_id: ruleSubsectionId,
        number_of_questions: Number(ruleCount),
      }),
    });
    if (res.ok) {
      setMessage("Rule added");
      await reloadExamData();
    } else {
      setMessage("Failed to add rule");
    }
  };

  const updateConfigField = (id, field, value) => {
    setConfigs((prev) => prev.map((cfg) => (cfg.id === id ? { ...cfg, [field]: value } : cfg)));
  };

  const updateTopicField = (id, field, value) => {
    setTopics((prev) => prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const saveTopicChanges = async (topic) => {
    const res = await fetch(`/api/topics/${topic.id}/`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({ title: topic.title, description: topic.description }),
    });
    setMessage(res.ok ? "Topic updated" : "Failed to update topic");
    if (res.ok) {
      await reloadStructureData();
    }
  };

  const deleteTopic = async (id) => {
    const res = await fetch(`/api/topics/${id}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Topic deleted" : "Failed to delete topic");
    if (res.ok) {
      await reloadStructureData();
    }
  };

  const updateSectionField = (id, field, value) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const saveSectionChanges = async (section) => {
    const res = await fetch(`/api/sections/${section.id}/`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({ title: section.title, topic: idValue(section.topic) }),
    });
    setMessage(res.ok ? "Section updated" : "Failed to update section");
    if (res.ok) {
      await reloadStructureData();
    }
  };

  const deleteSection = async (id) => {
    const res = await fetch(`/api/sections/${id}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Section deleted" : "Failed to delete section");
    if (res.ok) {
      await reloadStructureData();
      setSelectedSectionId("");
      setSelectedSubsectionId("");
      setSubsectionQuestions([]);
      setQuestionEdits({});
    }
  };

  const updateSubsectionField = (id, field, value) => {
    setSubsections((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const saveSubsectionChanges = async (sub) => {
    const res = await fetch(`/api/subsections/${sub.id}/`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({ title: sub.title, section: idValue(sub.section) }),
    });
    setMessage(res.ok ? "Subsection updated" : "Failed to update subsection");
    if (res.ok) {
      await reloadStructureData();
    }
  };

  const deleteSubsection = async (id) => {
    const res = await fetch(`/api/subsections/${id}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Subsection deleted" : "Failed to delete subsection");
    if (res.ok) {
      await reloadStructureData();
      if (String(selectedSubsectionId) === String(id)) {
        setSelectedSubsectionId("");
        setSubsectionQuestions([]);
        setQuestionEdits({});
      }
    }
  };

  const saveConfigChanges = async (cfg) => {
    const res = await fetch(`/api/exam-configs/${cfg.id}/`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({ title: cfg.title, is_active: !!cfg.is_active }),
    });
    setMessage(res.ok ? "Config updated" : "Failed to update config");
    if (res.ok) {
      await reloadExamData();
    }
  };

  const deleteConfig = async (id) => {
    const res = await fetch(`/api/exam-configs/${id}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Config deleted" : "Failed to delete config");
    if (res.ok) {
      await reloadExamData();
    }
  };

  const updatePartField = (id, field, value) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const savePartChanges = async (part) => {
    const res = await fetch(`/api/exam-parts/${part.id}/`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({
        title: part.title,
        description: part.description,
        duration_minutes: Number(part.duration_minutes),
        order: Number(part.order),
        config_id: Number(part.config_id),
      }),
    });
    setMessage(res.ok ? "Part updated" : "Failed to update part");
    if (res.ok) {
      await reloadExamData();
    }
  };

  const deletePart = async (id) => {
    const res = await fetch(`/api/exam-parts/${id}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Part deleted" : "Failed to delete part");
    if (res.ok) {
      await reloadExamData();
    }
  };

  const updateRuleField = (partId, ruleId, field, value) => {
    setParts((prev) =>
      prev.map((p) =>
        p.id === partId
          ? {
              ...p,
              rules: (p.rules || []).map((r) => (r.id === ruleId ? { ...r, [field]: value } : r)),
            }
          : p
      )
    );
  };

  const saveRuleChanges = async (partId, rule) => {
    const res = await fetch(`/api/exam-rules/${rule.id}/`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({
        part_id: Number(partId),
        subsection_id: rule.subsection_id ? Number(rule.subsection_id) : null,
        number_of_questions: Number(rule.number_of_questions),
      }),
    });
    setMessage(res.ok ? "Rule updated" : "Failed to update rule");
    if (res.ok) {
      await reloadExamData();
    }
  };

  const deleteRule = async (ruleId) => {
    const res = await fetch(`/api/exam-rules/${ruleId}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Rule deleted" : "Failed to delete rule");
    if (res.ok) {
      await reloadExamData();
    }
  };

  const mapQuestionEdits = (list) => {
    const next = {};
    list.forEach((q) => {
      next[q.id] = {
        text: q.text || "",
        passage_text: q.passage?.content || "",
        options: (q.options || []).map((o) => ({
          ...o,
          is_correct: !!o.is_correct,
        })),
      };
    });
    return next;
  };

  const fetchQuestionsForSubsection = async (subId) => {
    if (!subId) {
      setSubsectionQuestions([]);
      setQuestionEdits({});
      return;
    }
    const res = await fetch(`/api/questions/?subsection=${subId}`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      const data = await res.json();
      setSubsectionQuestions(data);
      setQuestionEdits(mapQuestionEdits(data));
    } else {
      setSubsectionQuestions([]);
      setQuestionEdits({});
    }
  };

  const updateQuestionEditField = (questionId, field, value) => {
    setQuestionEdits((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], [field]: value },
    }));
  };

  const updateQuestionOptionField = (questionId, optionId, field, value) => {
    setQuestionEdits((prev) => {
      const q = prev[questionId];
      if (!q) return prev;
      return {
        ...prev,
        [questionId]: {
          ...q,
          options: (q.options || []).map((opt) =>
            String(opt.id) === String(optionId) ? { ...opt, [field]: value } : opt
          ),
        },
      };
    });
  };

  const addOptionRow = (questionId) => {
    const newId = `new-${Date.now()}`;
    setQuestionEdits((prev) => {
      const q = prev[questionId] || { options: [] };
      return {
        ...prev,
        [questionId]: {
          ...q,
          options: [...(q.options || []), { id: newId, text: "", explanation: "", is_correct: false }],
        },
      };
    });
  };

  const saveQuestionEdits = async (questionId) => {
    const payload = questionEdits[questionId];
    if (!payload) return;
    const res = await fetch(`/api/questions/${questionId}/`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({
        text: payload.text,
        subsection: selectedSubsectionId ? Number(selectedSubsectionId) : undefined,
        passage_text: payload.passage_text,
        options: (payload.options || []).map((opt) => ({
          text: opt.text,
          explanation: opt.explanation,
          is_correct: !!opt.is_correct,
        })),
      }),
    });
    setMessage(res.ok ? "Question updated" : "Failed to update question");
    if (res.ok) {
      await fetchQuestionsForSubsection(selectedSubsectionId);
    }
  };

  const deleteQuestion = async (questionId) => {
    const res = await fetch(`/api/questions/${questionId}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Question deleted" : "Failed to delete question");
    if (res.ok) {
      await fetchQuestionsForSubsection(selectedSubsectionId);
    }
  };

  const saveOption = async (questionId, option) => {
    const body = {
      text: option.text,
      explanation: option.explanation,
      is_correct: !!option.is_correct,
      question_id: Number(questionId),
    };
    const hasId = option.id && !String(option.id).startsWith("new-");
    const url = hasId ? `/api/options/${option.id}/` : `/api/options/`;
    const method = hasId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: authHeaders,
      body: JSON.stringify(body),
    });
    setMessage(res.ok ? "Option saved" : "Failed to save option");
    if (res.ok) {
      await fetchQuestionsForSubsection(selectedSubsectionId);
    }
  };

  const updateNewQuestionField = (field, value) => {
    setNewQuestion((prev) => ({ ...prev, [field]: value }));
  };

  const updateNewQuestionOption = (idx, field, value) => {
    setNewQuestion((prev) => ({
      ...prev,
      options: prev.options.map((o, i) => (i === idx ? { ...o, [field]: value } : o)),
    }));
  };

  const addNewQuestionOption = () => {
    setNewQuestion((prev) => ({
      ...prev,
      options: [...prev.options, { text: "", explanation: "", is_correct: false }],
    }));
  };

  const createInlineQuestion = async () => {
    if (!selectedSubsectionId) {
      setMessage("Select a subsection first");
      return;
    }
    const res = await fetch("/api/questions/", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        text: newQuestion.text,
        subsection: Number(selectedSubsectionId),
        passage_text: newQuestion.passage_text,
        options: newQuestion.options.map((o) => ({
          text: o.text,
          explanation: o.explanation,
          is_correct: !!o.is_correct,
        })),
      }),
    });
    setMessage(res.ok ? "Question created" : "Failed to create question");
    if (res.ok) {
      setNewQuestion({ text: "", passage_text: "", options: defaultOptions.map((o) => ({ ...o })) });
      await fetchQuestionsForSubsection(selectedSubsectionId);
    }
  };

  const deleteOption = async (optionId) => {
    const res = await fetch(`/api/options/${optionId}/`, {
      method: "DELETE",
      headers: authHeaders,
    });
    setMessage(res.ok ? "Option deleted" : "Failed to delete option");
    if (res.ok) {
      await fetchQuestionsForSubsection(selectedSubsectionId);
    }
  };

  const structureTemplate = `{
  "topics": [
    {
      "title": "Sample Topic",
      "description": "Topic description",
      "sections": [
        {
          "title": "Section One",
          "description": "Section description",
          "subsections": [
            { "title": "Subsection A" },
            { "title": "Subsection B" }
          ]
        }
      ]
    }
  ]
}`;

  const questionsTemplate = `{
  "topics": [
    {
      "title": "Existing Topic Name",
      "sections": [
        {
          "title": "Section One",
          "subsections": [
            {
              "title": "Subsection A",
              "questions": [
                {
                  "text": "Question text?",
                  "options": [
                    { "text": "Option 1", "is_correct": false, "explanation": "Why 1" },
                    { "text": "Option 2", "is_correct": true, "explanation": "Why 2" },
                    { "text": "Option 3", "is_correct": false, "explanation": "Why 3" },
                    { "text": "Option 4", "is_correct": false, "explanation": "Why 4" }
                  ],
                  "explanation": "Fallback explanation if options omit it",
                  "passage_id": 1,
                  "passage_text": "Optional passage if you want to create a new one"
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}`;

  const examTemplate = `{
  "topic": "Existing Topic Name",
  "exam_config": {
    "title": "Sample Exam",
    "parts": [
      {
        "title": "Part 1",
        "description": "Shown before this part starts",
        "duration_minutes": 30,
        "order": 1,
        "rules": [
          { "subsection_title": "Reading A", "number_of_questions": 5 },
          { "subsection_title": "Reading B", "number_of_questions": 5 }
        ]
      },
      {
        "title": "Part 2",
        "description": "Another section of the exam",
        "duration_minutes": 25,
        "order": 2,
        "rules": [
          { "subsection_title": "Grammar", "number_of_questions": 10 },
          { "subsection_title": "Vocabulary", "number_of_questions": 10 }
        ]
      }
    ]
  }
}`;

  const handleStructureFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        setStructurePreview(JSON.stringify(json, null, 2));
        setStructureMessage("");
      } catch (err) {
        setStructurePreview(null);
        setStructureMessage("Invalid JSON");
      }
    };
    reader.readAsText(file);
  };

  const handleStructureSubmit = async () => {
    if (!structurePreview) {
      setStructureMessage("No JSON selected");
      return;
    }
    const formData = new FormData();
    formData.append("file", new Blob([structurePreview], { type: "application/json" }), "structure.json");
    const res = await fetch("/api/admin/upload/", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      setStructureMessage("Imported successfully");
      setStructurePreview(null);
    } else {
      try {
        const err = await res.json();
        setStructureMessage(err.error || "Failed to import");
      } catch {
        setStructureMessage("Failed to import");
      }
    }
  };

  const handleQuestionsFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        setQuestionsPreview(JSON.stringify(json, null, 2));
        setQuestionsMessage("");
      } catch (err) {
        setQuestionsPreview(null);
        setQuestionsMessage("Invalid JSON");
      }
    };
    reader.readAsText(file);
  };

  const handleQuestionsSubmit = async () => {
    if (!questionsPreview) {
      setQuestionsMessage("No JSON selected");
      return;
    }
    const formData = new FormData();
    formData.append("file", new Blob([questionsPreview], { type: "application/json" }), "questions.json");
    const res = await fetch("/api/admin/upload/", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      setQuestionsMessage("Imported successfully");
      setQuestionsPreview(null);
    } else {
      try {
        const err = await res.json();
        setQuestionsMessage(err.error || "Failed to import");
      } catch {
        setQuestionsMessage("Failed to import");
      }
    }
  };

  const handleExamFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        setExamPreview(JSON.stringify(json, null, 2));
        setExamMessage("");
      } catch (err) {
        setExamPreview(null);
        setExamMessage("Invalid JSON");
      }
    };
    reader.readAsText(file);
  };

  const handleExamSubmit = async () => {
    if (!examPreview) {
      setExamMessage("No JSON selected");
      return;
    }
    const formData = new FormData();
    formData.append("file", new Blob([examPreview], { type: "application/json" }), "exam.json");
    const res = await fetch("/api/admin/upload/", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (res.ok) {
      setExamMessage("Exam config imported");
      setExamPreview(null);
      await reloadExamData();
    } else {
      try {
        const err = await res.json();
        setExamMessage(err.error || "Failed to import");
      } catch {
        setExamMessage("Failed to import");
      }
    }
  };

  return (
    <div className="page-shell" style={{ display: "grid", gap: 18 }}>
      <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div className="heading" style={{ marginBottom: 4 }}>Admin Panel</div>
          <div className="muted">Manage structure, questions, and exam blueprints.</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Link to="/admin/users" className="btn">Manage Users</Link>
          {message && <div className="badge" style={{ background: "rgba(34,211,238,0.12)", color: "var(--accent)" }}>{message}</div>}
        </div>
      </div>

      <section className="grid grid-2">
        <form onSubmit={handleCreateTopic} className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Create Topic</div>
          <input className="input" placeholder="Title" value={topicTitle} onChange={(e) => setTopicTitle(e.target.value)} />
          <textarea className="textarea" placeholder="Description" value={topicDescription} onChange={(e) => setTopicDescription(e.target.value)} />
          <button className="btn btn-primary" type="submit">Save Topic</button>
        </form>

        <form onSubmit={handleCreateSection} className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Create Section</div>
          <select className="select" value={sectionTopicId} onChange={(e) => setSectionTopicId(e.target.value)}>
            <option value="">Select Topic</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
          <input className="input" placeholder="Section title" value={sectionTitle} onChange={(e) => setSectionTitle(e.target.value)} />
          <button className="btn btn-primary" type="submit">Save Section</button>
        </form>
      </section>

      <section className="panel" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div className="card-title">Manage Topics</div>
            <div className="muted">Edit titles/descriptions, delete topics, or refresh.</div>
          </div>
          <button className="btn btn-ghost" type="button" onClick={reloadStructureData}>Refresh</button>
        </div>
        {topics.length === 0 ? (
          <div className="muted">No topics yet.</div>
        ) : (
          <div className="grid" style={{ gap: 10 }}>
            {topics.map((t) => (
              <div key={t.id} className="panel" style={{ display: "grid", gap: 8, background: "rgba(255,255,255,0.02)" }}>
                <div className="card-title" style={{ margin: 0 }}>Topic #{t.id}</div>
                <input
                  className="input"
                  value={t.title || ""}
                  onChange={(e) => updateTopicField(t.id, "title", e.target.value)}
                  placeholder="Title"
                />
                <textarea
                  className="textarea"
                  value={t.description || ""}
                  onChange={(e) => updateTopicField(t.id, "description", e.target.value)}
                  placeholder="Description"
                  style={{ minHeight: 70 }}
                />
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-primary" type="button" onClick={() => saveTopicChanges(t)}>Save Topic</button>
                  <button className="btn btn-ghost" type="button" onClick={() => deleteTopic(t.id)}>Delete Topic</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div className="card-title">Manage Structure & Questions</div>
            <div className="muted">Select a topic → section → subsection to edit titles, questions, and options.</div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-ghost" type="button" onClick={reloadStructureData}>Refresh Structure</button>
            {selectedSubsectionId && (
              <button className="btn btn-ghost" type="button" onClick={() => fetchQuestionsForSubsection(selectedSubsectionId)}>Reload Questions</button>
            )}
          </div>
        </div>

        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <select
            className="select"
            value={selectedTopicId}
            onChange={(e) => {
              setSelectedTopicId(e.target.value);
              setSelectedSectionId("");
              setSelectedSubsectionId("");
              setSubsectionQuestions([]);
              setQuestionEdits({});
            }}
          >
            <option value="">Select Topic</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>

          <select
            className="select"
            value={selectedSectionId}
            onChange={(e) => {
              setSelectedSectionId(e.target.value);
              setSelectedSubsectionId("");
              setSubsectionQuestions([]);
              setQuestionEdits({});
            }}
            disabled={!selectedTopicId}
          >
            <option value="">Select Section</option>
            {filteredSections.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>

          <select
            className="select"
            value={selectedSubsectionId}
            onChange={(e) => setSelectedSubsectionId(e.target.value)}
            disabled={!selectedSectionId}
          >
            <option value="">Select Subsection</option>
            {filteredSubsections.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
        </div>

        {selectedTopicId && (
          <div className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 10 }}>
            <div className="card-title" style={{ margin: 0 }}>Sections in Topic</div>
            {filteredSections.length === 0 ? (
              <div className="muted">No sections for this topic.</div>
            ) : (
              <div className="grid" style={{ gap: 8 }}>
                {filteredSections.map((s) => (
                  <div key={s.id} className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 6 }}>
                    <input
                      className="input"
                      value={s.title || ""}
                      onChange={(e) => updateSectionField(s.id, "title", e.target.value)}
                      placeholder="Section title"
                    />
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="btn btn-primary" type="button" onClick={() => saveSectionChanges(s)}>Save Section</button>
                      <button className="btn btn-ghost" type="button" onClick={() => deleteSection(s.id)}>Delete Section</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {selectedSectionId && (
          <div className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 10 }}>
            <div className="card-title" style={{ margin: 0 }}>Subsections in Section</div>
            {filteredSubsections.length === 0 ? (
              <div className="muted">No subsections for this section.</div>
            ) : (
              <div className="grid" style={{ gap: 8 }}>
                {filteredSubsections.map((s) => (
                  <div key={s.id} className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 6 }}>
                    <input
                      className="input"
                      value={s.title || ""}
                      onChange={(e) => updateSubsectionField(s.id, "title", e.target.value)}
                      placeholder="Subsection title"
                    />
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="btn btn-primary" type="button" onClick={() => saveSubsectionChanges(s)}>Save Subsection</button>
                      <button className="btn btn-ghost" type="button" onClick={() => deleteSubsection(s.id)}>Delete Subsection</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {selectedSubsectionId && (
          <div className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 10 }}>
            <div className="card-title" style={{ margin: 0 }}>Questions in Subsection</div>
            <div className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 8 }}>
              <div className="muted" style={{ fontSize: 12 }}>Add Question</div>
              <textarea
                className="textarea"
                value={newQuestion.text}
                onChange={(e) => updateNewQuestionField("text", e.target.value)}
                placeholder="Question text"
              />
              <textarea
                className="textarea"
                value={newQuestion.passage_text}
                onChange={(e) => updateNewQuestionField("passage_text", e.target.value)}
                placeholder="Passage (optional)"
              />
              <div className="muted" style={{ fontSize: 12 }}>Options</div>
              <div className="grid" style={{ gap: 8 }}>
                {newQuestion.options.map((opt, idx) => (
                  <div key={idx} className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="muted">Option {idx + 1}</span>
                      <label className="muted" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <input
                          type="checkbox"
                          checked={!!opt.is_correct}
                          onChange={(e) => updateNewQuestionOption(idx, "is_correct", e.target.checked)}
                        />
                        Correct
                      </label>
                    </div>
                    <input
                      className="input"
                      value={opt.text}
                      onChange={(e) => updateNewQuestionOption(idx, "text", e.target.value)}
                      placeholder="Option text"
                    />
                    <input
                      className="input"
                      value={opt.explanation}
                      onChange={(e) => updateNewQuestionOption(idx, "explanation", e.target.value)}
                      placeholder="Explanation"
                    />
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn btn-ghost" type="button" onClick={addNewQuestionOption}>Add Option</button>
                <button className="btn btn-primary" type="button" onClick={createInlineQuestion}>Save Question</button>
              </div>
            </div>
            {subsectionQuestions.length === 0 ? (
              <div className="muted">No questions yet. Use the Create Question form above.</div>
            ) : (
              <div className="grid" style={{ gap: 10 }}>
                {subsectionQuestions.map((q) => {
                  const edit = questionEdits[q.id] || { options: [] };
                  return (
                    <div key={q.id} className="panel" style={{ background: "rgba(255,255,255,0.02)", display: "grid", gap: 8 }}>
                      <div className="muted" style={{ fontSize: 12 }}>Question #{q.id}</div>
                      <textarea
                        className="textarea"
                        value={edit.text || ""}
                        onChange={(e) => updateQuestionEditField(q.id, "text", e.target.value)}
                        placeholder="Question text"
                      />
                      <textarea
                        className="textarea"
                        value={edit.passage_text || ""}
                        onChange={(e) => updateQuestionEditField(q.id, "passage_text", e.target.value)}
                        placeholder="Passage (leave empty to remove)"
                      />
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button className="btn btn-primary" type="button" onClick={() => saveQuestionEdits(q.id)}>Save Question</button>
                        <button className="btn btn-ghost" type="button" onClick={() => deleteQuestion(q.id)}>Delete Question</button>
                        <button className="btn btn-ghost" type="button" onClick={() => addOptionRow(q.id)}>Add Option</button>
                      </div>

                      <div className="muted" style={{ fontSize: 12 }}>Options</div>
                      <div className="grid" style={{ gap: 8 }}>
                        {(edit.options || []).map((opt) => (
                          <div key={opt.id || `opt-${q.id}-${Math.random()}`} className="panel" style={{ display: "grid", gap: 6, background: "rgba(255,255,255,0.02)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span className="muted">Option</span>
                              <label className="muted" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <input
                                  type="checkbox"
                                  checked={!!opt.is_correct}
                                  onChange={(e) => updateQuestionOptionField(q.id, opt.id, "is_correct", e.target.checked)}
                                />
                                Correct
                              </label>
                            </div>
                            <input
                              className="input"
                              value={opt.text || ""}
                              onChange={(e) => updateQuestionOptionField(q.id, opt.id, "text", e.target.value)}
                              placeholder="Option text"
                            />
                            <input
                              className="input"
                              value={opt.explanation || ""}
                              onChange={(e) => updateQuestionOptionField(q.id, opt.id, "explanation", e.target.value)}
                              placeholder="Explanation"
                            />
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <button className="btn btn-primary" type="button" onClick={() => saveOption(q.id, opt)}>Save Option</button>
                              {!String(opt.id).startsWith("new-") && (
                                <button className="btn btn-ghost" type="button" onClick={() => deleteOption(opt.id)}>Delete Option</button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      <section className="grid grid-2">
        <form onSubmit={handleCreateSubsection} className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Create Subsection</div>
          <select className="select" value={subsectionParentSectionId} onChange={(e) => setSubsectionParentSectionId(e.target.value)}>
            <option value="">Select Section</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
          <input className="input" placeholder="Subsection title" value={subTitle} onChange={(e) => setSubTitle(e.target.value)} />
          <button className="btn btn-primary" type="submit">Save Subsection</button>
        </form>

        <form onSubmit={handleQuestionCreate} className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Create Question</div>
          <select className="select" value={questionSubsectionId} onChange={(e) => setQuestionSubsectionId(e.target.value)}>
            <option value="">Select Subsection</option>
            {subsections.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
          <textarea className="textarea" placeholder="Question text" value={questionText} onChange={(e) => setQuestionText(e.target.value)} />
          <textarea className="textarea" placeholder="Passage (optional)" value={passageText} onChange={(e) => setPassageText(e.target.value)} />
          <div className="grid" style={{ gap: 8 }}>
            {options.map((opt, idx) => (
              <div key={idx} className="question-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span className="muted">Option {idx + 1}</span>
                  <label className="muted" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                    <input type="checkbox" checked={opt.is_correct} onChange={(e) => handleOptionChange(idx, "is_correct", e.target.checked)} />
                    Correct
                  </label>
                </div>
                <input className="input" placeholder="Text" value={opt.text} onChange={(e) => handleOptionChange(idx, "text", e.target.value)} />
                <input className="input" placeholder="Explanation" value={opt.explanation} onChange={(e) => handleOptionChange(idx, "explanation", e.target.value)} style={{ marginTop: 6 }} />
              </div>
            ))}
          </div>
          <button className="btn btn-primary" type="submit">Save Question</button>
        </form>
      </section>

      <section className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
        <form onSubmit={handleConfigCreate} className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Exam Config</div>
          <select className="select" value={configTopicId} onChange={(e) => setConfigTopicId(e.target.value)}>
            <option value="">Select Topic</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
          <input className="input" placeholder="Config title" value={configTitle} onChange={(e) => setConfigTitle(e.target.value)} />
          <button className="btn btn-primary" type="submit">Create Config</button>
        </form>

        <form onSubmit={handlePartCreate} className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Add Part</div>
          <select className="select" value={configId} onChange={(e) => setConfigId(e.target.value)}>
            <option value="">Select Config</option>
            {configs.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input className="input" placeholder="Part title" value={partTitle} onChange={(e) => setPartTitle(e.target.value)} />
          <textarea className="textarea" placeholder="Description (shown before starting part)" value={partDescription} onChange={(e) => setPartDescription(e.target.value)} />
          <input className="input" type="number" placeholder="Duration (minutes)" value={partDuration} onChange={(e) => setPartDuration(e.target.value)} />
          <input className="input" type="number" placeholder="Order" value={partOrder} onChange={(e) => setPartOrder(e.target.value)} />
          <button className="btn btn-primary" type="submit">Create Part</button>
        </form>

        <form onSubmit={handleRuleCreate} className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Add Rule</div>
          <select className="select" value={partId} onChange={(e) => setPartId(e.target.value)}>
            <option value="">Select Part</option>
            {parts.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
          <select className="select" value={ruleSubsectionId} onChange={(e) => setRuleSubsectionId(e.target.value)}>
            <option value="">Select Subsection</option>
            {subsections.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
          <input className="input" type="number" placeholder="Number of questions" value={ruleCount} onChange={(e) => setRuleCount(e.target.value)} />
          <button className="btn btn-primary" type="submit">Add Rule</button>
        </form>
      </section>

      <section className="panel" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <div className="card-title">Manage Existing Exams</div>
            <div className="muted">Edit configs, tweak parts/rules, delete pieces, or refresh to sync.</div>
          </div>
          <button className="btn btn-ghost" type="button" onClick={reloadExamData}>Refresh</button>
        </div>

        {configs.length === 0 ? (
          <div className="muted">No exam configs yet.</div>
        ) : (
          <div className="grid" style={{ gap: 12 }}>
            {configs.map((cfg) => {
              const cfgParts = parts.filter(
                (p) => p.config_id === cfg.id || p.config === cfg.id || (p.config && p.config.id === cfg.id)
              );
              return (
                <div key={cfg.id} className="panel" style={{ display: "grid", gap: 10, background: "rgba(255,255,255,0.02)" }}>
                  <div className="card-title" style={{ margin: 0 }}>Config: {cfg.title}</div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                      className="input"
                      style={{ minWidth: 200 }}
                      value={cfg.title || ""}
                      onChange={(e) => updateConfigField(cfg.id, "title", e.target.value)}
                      placeholder="Config title"
                    />
                    <label className="muted" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={!!cfg.is_active}
                        onChange={(e) => updateConfigField(cfg.id, "is_active", e.target.checked)}
                      />
                      Active
                    </label>
                    <button className="btn btn-primary" type="button" onClick={() => saveConfigChanges(cfg)}>Save Config</button>
                    <button className="btn btn-ghost" type="button" onClick={() => deleteConfig(cfg.id)}>Delete Config</button>
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>Topic: {cfg.topic?.title || cfg.topic || ""}</div>

                  <div style={{ display: "grid", gap: 10 }}>
                    {cfgParts.length === 0 ? (
                      <div className="muted">No parts for this config.</div>
                    ) : (
                      cfgParts.map((part) => (
                        <div
                          key={part.id}
                          className="panel"
                          style={{ display: "grid", gap: 8, background: "rgba(255,255,255,0.02)" }}
                        >
                          <div className="card-title" style={{ margin: 0 }}>Part {part.order ?? ""}</div>
                          <input
                            className="input"
                            value={part.title || ""}
                            onChange={(e) => updatePartField(part.id, "title", e.target.value)}
                            placeholder="Part title"
                          />
                          <textarea
                            className="textarea"
                            value={part.description || ""}
                            onChange={(e) => updatePartField(part.id, "description", e.target.value)}
                            placeholder="Description (shown before starting part)"
                            style={{ minHeight: 60 }}
                          />
                          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
                            <input
                              className="input"
                              type="number"
                              value={part.duration_minutes ?? ""}
                              onChange={(e) => updatePartField(part.id, "duration_minutes", e.target.value)}
                              placeholder="Duration (min)"
                            />
                            <input
                              className="input"
                              type="number"
                              value={part.order ?? ""}
                              onChange={(e) => updatePartField(part.id, "order", e.target.value)}
                              placeholder="Order"
                            />
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <button className="btn btn-primary" type="button" onClick={() => savePartChanges(part)}>Save Part</button>
                              <button className="btn btn-ghost" type="button" onClick={() => deletePart(part.id)}>Delete Part</button>
                            </div>
                          </div>

                          <div className="muted" style={{ fontSize: 12 }}>Rules</div>
                          <div style={{ display: "grid", gap: 8 }}>
                            {(part.rules || []).length === 0 ? (
                              <div className="muted">No rules for this part.</div>
                            ) : (
                              part.rules.map((rule) => (
                                <div
                                  key={rule.id}
                                  className="panel"
                                  style={{ display: "grid", gap: 6, background: "rgba(255,255,255,0.02)" }}
                                >
                                  <select
                                    className="select"
                                    value={rule.subsection_id || ""}
                                    onChange={(e) => updateRuleField(part.id, rule.id, "subsection_id", e.target.value)}
                                  >
                                    <option value="">Select subsection</option>
                                    {subsections.map((s) => (
                                      <option key={s.id} value={s.id}>{s.title}</option>
                                    ))}
                                  </select>
                                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                                    <input
                                      className="input"
                                      type="number"
                                      value={rule.number_of_questions ?? ""}
                                      onChange={(e) => updateRuleField(part.id, rule.id, "number_of_questions", e.target.value)}
                                      placeholder="Questions"
                                      style={{ minWidth: 120 }}
                                    />
                                    <button
                                      className="btn btn-primary"
                                      type="button"
                                      onClick={() => saveRuleChanges(part.id, rule)}
                                    >
                                      Update Rule
                                    </button>
                                    <button className="btn btn-ghost" type="button" onClick={() => deleteRule(rule.id)}>Delete</button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid grid-2">
        <div className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Upload Structure (Topic → Sections → Subsections)</div>
          <div className="muted">No questions needed here. Quick subsection upload also supported.</div>
          <pre className="panel" style={{ background: "rgba(255,255,255,0.02)", fontSize: 12, maxHeight: 220, overflow: "auto" }}>{structureTemplate}</pre>
          <input type="file" accept=".json" className="input" onChange={handleStructureFileChange} />
          {structurePreview && (
            <div className="panel" style={{ background: "rgba(255,255,255,0.02)", maxHeight: 220, overflow: "auto", fontSize: 12 }}>
              <div className="card-title">Preview</div>
              <pre>{structurePreview}</pre>
            </div>
          )}
          <button className="btn btn-primary" type="button" onClick={handleStructureSubmit}>Submit Structure</button>
          {structureMessage && <div style={{ color: structureMessage.includes("Fail") ? "#f87171" : "#22c55e" }}>{structureMessage}</div>}
        </div>

        <div className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Upload Questions for Existing Topic</div>
          <div className="muted">Include Topic → Sections → Subsections → Questions → Options (correct + explanation). Match titles to existing topics/sections/subsections.</div>
          <pre className="panel" style={{ background: "rgba(255,255,255,0.02)", fontSize: 12, maxHeight: 220, overflow: "auto" }}>{questionsTemplate}</pre>
          <input type="file" accept=".json" className="input" onChange={handleQuestionsFileChange} />
          {questionsPreview && (
            <div className="panel" style={{ background: "rgba(255,255,255,0.02)", maxHeight: 220, overflow: "auto", fontSize: 12 }}>
              <div className="card-title">Preview</div>
              <pre>{questionsPreview}</pre>
            </div>
          )}
          <button className="btn btn-primary" type="button" onClick={handleQuestionsSubmit}>Submit Questions</button>
          {questionsMessage && <div style={{ color: questionsMessage.includes("Fail") ? "#f87171" : "#22c55e" }}>{questionsMessage}</div>}
        </div>
      </section>

      <section className="grid grid-2">
        <div className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Upload Exam Blueprint (Config → Parts → Rules)</div>
          <div className="muted">Maps existing subsections into timed parts. Description is shown to students before each part starts.</div>
          <pre className="panel" style={{ background: "rgba(255,255,255,0.02)", fontSize: 12, maxHeight: 220, overflow: "auto" }}>{examTemplate}</pre>
          <input type="file" accept=".json" className="input" onChange={handleExamFileChange} />
          {examPreview && (
            <div className="panel" style={{ background: "rgba(255,255,255,0.02)", maxHeight: 220, overflow: "auto", fontSize: 12 }}>
              <div className="card-title">Preview</div>
              <pre>{examPreview}</pre>
            </div>
          )}
          <button className="btn btn-primary" type="button" onClick={handleExamSubmit}>Submit Exam Blueprint</button>
          {examMessage && <div style={{ color: examMessage.includes("Fail") ? "#f87171" : "#22c55e" }}>{examMessage}</div>}
        </div>
        <div className="panel" style={{ display: "grid", gap: 10 }}>
          <div className="card-title">Exam Upload Notes</div>
          <div className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
            <ul style={{ paddingLeft: 16, margin: 0, display: "grid", gap: 4 }}>
              <li>Match subsections by title within the same topic.</li>
              <li>Each part needs duration_minutes and order; description is optional.</li>
              <li>Rules pull questions randomly from the chosen subsection; ensure enough questions exist.</li>
              <li>Upload structure/questions first, then the exam blueprint.</li>
              <li>After upload, refresh exams to verify parts and rules.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
