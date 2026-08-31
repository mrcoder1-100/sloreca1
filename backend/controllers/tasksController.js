const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");

async function list(req, res) {
  const { projectId } = req.query;
  const tasks = await readJson("tasks");
  const filtered = projectId ? tasks.filter((t) => t.projectId === projectId) : tasks;
  return res.json(filtered);
}

async function create(req, res) {
  const { projectId, title, description = "", status = "backlog", assignee = "" } = req.body || {};
  if (!projectId || !title) return res.status(400).json({ error: "projectId and title are required" });
  const tasks = await readJson("tasks");
  const newTask = {
    id: `t-${randomUUID().slice(0, 8)}`,
    projectId,
    title,
    description,
    status,
    assignee,
    comments: [],
  };
  tasks.push(newTask);
  await writeJson("tasks", tasks);
  return res.status(201).json(newTask);
}

async function update(req, res) {
  const { id } = req.params;
  const updates = req.body || {};
  const tasks = await readJson("tasks");
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  tasks[idx] = { ...tasks[idx], ...updates };
  await writeJson("tasks", tasks);
  return res.json(tasks[idx]);
}

async function addComment(req, res) {
  const { id } = req.params;
  const { author, text } = req.body || {};
  if (!author || !text) return res.status(400).json({ error: "author and text are required" });
  const tasks = await readJson("tasks");
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  const comment = { author, text, date: new Date().toISOString().slice(0, 10) };
  tasks[idx].comments = [...tasks[idx].comments, comment];
  await writeJson("tasks", tasks);
  return res.json(tasks[idx]);
}

async function remove(req, res) {
  const { id } = req.params;
  const tasks = await readJson("tasks");
  const next = tasks.filter((t) => t.id !== id);
  if (next.length === tasks.length) return res.status(404).json({ error: "Not found" });
  await writeJson("tasks", next);
  return res.status(204).end();
}

module.exports = {
  list,
  create,
  update,
  addComment,
  remove,
};
