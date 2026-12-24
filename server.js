import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

let notes = [
  {
    id: 1,
    title: "Express routing checklist",
    content: "Remember to declare specific routes like /api/notes/stats before /:id.",
    createdAt: "2026-12-10T08:00:00.000Z",
    updatedAt: "2026-12-10T08:00:00.000Z",
  },
  {
    id: 2,
    title: "React + Vite CRUD notes",
    content: "Show inline errors for 400 responses and disable buttons during requests.",
    createdAt: "2026-12-12T10:30:00.000Z",
    updatedAt: "2026-12-12T10:30:00.000Z",
  },
  {
    id: 3,
    title: "PowerShell curl quoting",
    content: "Use Invoke-RestMethod or --data-raw with escaped quotes when testing JSON.",
    createdAt: "2026-12-15T14:15:00.000Z",
    updatedAt: "2026-12-15T14:15:00.000Z",
  },
];

function parseNoteId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

function validateNotePayload(body, { partial = false } = {}) {
  const { title, content } = body ?? {};

  if (!partial || title !== undefined) {
    if (typeof title !== "string" || title.trim().length === 0) {
      return "Field 'title' is required and must be a non-empty string.";
    }
    if (title.trim().length > 120) {
      return "Field 'title' must be 120 characters or fewer.";
    }
  }

  if (content !== undefined) {
    if (typeof content !== "string") {
      return "Field 'content' must be a string.";
    }
    if (content.length > 1000) {
      return "Field 'content' must be 1000 characters or fewer.";
    }
  }

  return null;
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// GET /api/notes?sort=newest|oldest&q=keyword
app.get("/api/notes", (req, res) => {
  const { sort, q } = req.query;
  let result = [...notes];

  if (typeof q === "string" && q.trim() !== "") {
    const keyword = q.trim().toLowerCase();
    result = result.filter(
      (note) =>
        note.title.toLowerCase().includes(keyword) ||
        note.content.toLowerCase().includes(keyword)
    );
  }

  if (sort === "newest") {
    result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else if (sort === "oldest") {
    result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }

  res.json(result);
});

// GET /api/notes/:id
app.get("/api/notes/:id", (req, res) => {
  const id = parseNoteId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid note id." });
  }

  const note = notes.find((item) => item.id === id);
  if (!note) {
    return res.status(404).json({ error: "Note not found." });
  }

  res.json(note);
});

// POST /api/notes
app.post("/api/notes", (req, res) => {
  const validationError = validateNotePayload(req.body, { partial: false });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const now = new Date().toISOString();
  const nextId =
    notes.length > 0 ? Math.max(...notes.map((item) => item.id)) + 1 : 1;

  const newNote = {
    id: nextId,
    title: req.body.title.trim(),
    content: typeof req.body.content === "string" ? req.body.content : "",
    createdAt: now,
    updatedAt: now,
  };

  notes.push(newNote);
  return res.status(201).json(newNote);
});

// PUT /api/notes/:id
app.put("/api/notes/:id", (req, res) => {
  const id = parseNoteId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid note id." });
  }

  const index = notes.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Note not found." });
  }

  const validationError = validateNotePayload(req.body, { partial: true });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const current = notes[index];
  const updatedNote = {
    id: current.id,
    title:
      req.body.title !== undefined ? req.body.title.trim() : current.title,
    content:
      req.body.content !== undefined ? req.body.content : current.content,
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
  };

  notes[index] = updatedNote;
  return res.json(updatedNote);
});

// DELETE /api/notes/:id
app.delete("/api/notes/:id", (req, res) => {
  const id = parseNoteId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid note id." });
  }

  const index = notes.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Note not found." });
  }

  const [deleted] = notes.splice(index, 1);
  return res.json({ deleted });
});

app.listen(PORT, () => {
  console.log(`Notes API running at http://localhost:${PORT}`);
});