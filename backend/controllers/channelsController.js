const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");
const { sendChannelInvites } = require("../services/emailService");

async function list(req, res) {
  const channels = await readJson("channels");
  return res.json(channels);
}

async function create(req, res) {
  const { name, description = "", members = [], invites = [] } = req.body || {};
  if (!name) return res.status(400).json({ error: "Name is required" });
  const channels = await readJson("channels");
  const newChannel = {
    id: `ch-${randomUUID().slice(0, 8)}`,
    name,
    description,
    members,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  channels.push(newChannel);
  await writeJson("channels", channels);
  try {
    await sendChannelInvites({
      invites,
      channel: newChannel,
      inviter: req.user?.email,
    });
  } catch {
    // Non-blocking invite failure
  }
  return res.status(201).json(newChannel);
}

async function update(req, res) {
  const { id } = req.params;
  const updates = req.body || {};
  const channels = await readJson("channels");
  const idx = channels.findIndex((c) => c.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  channels[idx] = { ...channels[idx], ...updates };
  await writeJson("channels", channels);
  return res.json(channels[idx]);
}

async function remove(req, res) {
  const { id } = req.params;
  const channels = await readJson("channels");
  const next = channels.filter((c) => c.id !== id);
  if (next.length === channels.length) return res.status(404).json({ error: "Not found" });
  await writeJson("channels", next);
  return res.status(204).end();
}

module.exports = {
  list,
  create,
  update,
  remove,
};
