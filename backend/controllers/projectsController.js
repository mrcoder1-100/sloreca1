const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");

async function list(req, res) {
  const projects = await readJson("projects");
  const tasks = await readJson("tasks");
  const withTasks = projects.map((p) => ({
    ...p,
    tasks: tasks.filter((t) => t.projectId === p.id),
  }));
  return res.json(withTasks);
}

async function create(req, res) {
  const {
    name,
    description = "",
    progress = 0,
    members = [],
    color = "#005542",
    channelId,
    owner = "",
    status = "not-started",
    deadline = "",
    files = [],
    discussions = [],
  } = req.body || {};
  if (!name) return res.status(400).json({ error: "name is required" });
  const projects = await readJson("projects");
  const newProject = {
    id: `p-${randomUUID().slice(0, 8)}`,
    name,
    description,
    progress,
    members,
    color,
    channelId,
    owner,
    status,
    deadline,
    files,
    discussions,
  };
  projects.push(newProject);
  await writeJson("projects", projects);
  return res.status(201).json({ ...newProject, tasks: [] });
}

async function update(req, res) {
  const { id } = req.params;
  const updates = req.body || {};
  const projects = await readJson("projects");
  const idx = projects.findIndex((p) => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  projects[idx] = { ...projects[idx], ...updates };
  await writeJson("projects", projects);
  const tasks = await readJson("tasks");
  return res.json({ ...projects[idx], tasks: tasks.filter((t) => t.projectId === id) });
}

async function remove(req, res) {
  const { id } = req.params;
  const projects = await readJson("projects");
  const next = projects.filter((p) => p.id !== id);
  if (next.length === projects.length) return res.status(404).json({ error: "Not found" });
  await writeJson("projects", next);
  return res.status(204).end();
}

module.exports = {
  list,
  create,
  update,
  remove,
};
