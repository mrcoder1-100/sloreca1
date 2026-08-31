const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");

async function list(req, res) {
  const { channelId } = req.query;
  const docs = await readJson("docs");
  const filtered = channelId ? docs.filter((d) => d.channelId === channelId) : docs;
  return res.json(filtered);
}

async function create(req, res) {
  const { channelId, title, content, author } = req.body || {};
  if (!title || !content || !author) return res.status(400).json({ error: "title, content, and author are required" });
  const docs = await readJson("docs");
  const newDoc = {
    id: `d-${randomUUID().slice(0, 8)}`,
    channelId,
    title,
    content,
    author,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  docs.push(newDoc);
  await writeJson("docs", docs);
  return res.status(201).json(newDoc);
}

async function update(req, res) {
  const { id } = req.params;
  const updates = req.body || {};
  const docs = await readJson("docs");
  const idx = docs.findIndex((d) => d.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  docs[idx] = { ...docs[idx], ...updates, updatedAt: new Date().toISOString().slice(0, 10) };
  await writeJson("docs", docs);
  return res.json(docs[idx]);
}

async function remove(req, res) {
  const { id } = req.params;
  const docs = await readJson("docs");
  const next = docs.filter((d) => d.id !== id);
  if (next.length === docs.length) return res.status(404).json({ error: "Not found" });
  await writeJson("docs", next);
  return res.status(204).end();
}

module.exports = {
  list,
  create,
  update,
  remove,
};
