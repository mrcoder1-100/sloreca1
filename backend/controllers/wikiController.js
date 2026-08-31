const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");

async function list(req, res) {
  const wiki = await readJson("wiki");
  return res.json(wiki);
}

async function create(req, res) {
  const { title, content, category = "guide", author = "Unknown" } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: "title and content are required" });
  const wiki = await readJson("wiki");
  const newPage = {
    id: `w-${randomUUID().slice(0, 8)}`,
    title,
    content,
    category,
    author,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  wiki.push(newPage);
  await writeJson("wiki", wiki);
  return res.status(201).json(newPage);
}

async function update(req, res) {
  const { id } = req.params;
  const updates = req.body || {};
  const wiki = await readJson("wiki");
  const idx = wiki.findIndex((w) => w.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  wiki[idx] = { ...wiki[idx], ...updates, updatedAt: new Date().toISOString().slice(0, 10) };
  await writeJson("wiki", wiki);
  return res.json(wiki[idx]);
}

async function remove(req, res) {
  const { id } = req.params;
  const wiki = await readJson("wiki");
  const next = wiki.filter((w) => w.id !== id);
  if (next.length === wiki.length) return res.status(404).json({ error: "Not found" });
  await writeJson("wiki", next);
  return res.status(204).end();
}

module.exports = {
  list,
  create,
  update,
  remove,
};
