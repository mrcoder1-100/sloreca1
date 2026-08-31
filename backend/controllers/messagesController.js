const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");

async function list(req, res) {
  const { channelId } = req.query;
  const messages = await readJson("messages");
  const filtered = channelId ? messages.filter((m) => m.channelId === channelId) : messages;
  return res.json(filtered);
}

async function create(req, res) {
  const { channelId, author, content, parentId } = req.body || {};
  if (!channelId || !author || !content) {
    return res.status(400).json({ error: "channelId, author, and content are required" });
  }
  const messages = await readJson("messages");
  const newMessage = {
    id: `m-${randomUUID().slice(0, 8)}`,
    channelId,
    author,
    content,
    timestamp: new Date().toISOString(),
    reactions: [],
    threadCount: 0,
    parentId: parentId || undefined,
  };
  messages.push(newMessage);
  if (parentId) {
    const parent = messages.find((m) => m.id === parentId);
    if (parent) parent.threadCount = (parent.threadCount || 0) + 1;
  }
  await writeJson("messages", messages);
  return res.status(201).json(newMessage);
}

async function addReaction(req, res) {
  const { id } = req.params;
  const { emoji } = req.body || {};
  if (!emoji) return res.status(400).json({ error: "emoji is required" });
  const messages = await readJson("messages");
  const idx = messages.findIndex((m) => m.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  const msg = messages[idx];
  const existing = msg.reactions.find((r) => r.emoji === emoji);
  if (existing) existing.count += 1;
  else msg.reactions.push({ emoji, count: 1 });
  messages[idx] = msg;
  await writeJson("messages", messages);
  return res.json(msg);
}

module.exports = {
  list,
  create,
  addReaction,
};
