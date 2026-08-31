const { randomUUID } = require("crypto");
const path = require("path");
const { readJson, writeJson } = require("../utils/db");

async function list(req, res) {
  const { channelId } = req.query;
  const files = await readJson("files");
  const filtered = channelId ? files.filter((f) => f.channelId === channelId) : files;
  return res.json(filtered);
}

async function upload(req, res) {
  const file = req.file;
  const { channelId, uploadedBy = "Unknown", type = "document" } = req.body || {};
  if (!file) return res.status(400).json({ error: "File is required" });
  const files = await readJson("files");
  const newFile = {
    id: `f-${randomUUID().slice(0, 8)}`,
    channelId,
    name: file.originalname,
    size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
    uploadedBy,
    uploadedAt: new Date().toISOString().slice(0, 10),
    type,
    url: `/uploads/${path.basename(file.path)}`,
  };
  files.push(newFile);
  await writeJson("files", files);
  return res.status(201).json(newFile);
}

module.exports = {
  list,
  upload,
};
