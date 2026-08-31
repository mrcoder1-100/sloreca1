const { readJson } = require("../utils/db");

async function search(req, res) {
  const q = String(req.query.q || "").trim().toLowerCase();
  if (q.length < 2) return res.json([]);
  const [messages, docs, wiki, files] = await Promise.all([
    readJson("messages"),
    readJson("docs"),
    readJson("wiki"),
    readJson("files"),
  ]);
  const results = [];
  messages.forEach((m) => {
    if (m.content.toLowerCase().includes(q)) {
      results.push({ type: "Message", title: m.author, snippet: m.content.slice(0, 100), id: m.channelId });
    }
  });
  docs.forEach((d) => {
    if (d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q)) {
      results.push({ type: "Document", title: d.title, snippet: d.content.slice(0, 100), id: d.id });
    }
  });
  wiki.forEach((w) => {
    if (w.title.toLowerCase().includes(q) || w.content.toLowerCase().includes(q)) {
      results.push({ type: "Wiki", title: w.title, snippet: w.content.slice(0, 100), id: w.id });
    }
  });
  files.forEach((f) => {
    if (f.name.toLowerCase().includes(q)) {
      results.push({ type: "File", title: f.name, snippet: f.type || "file", id: f.id });
    }
  });
  return res.json(results);
}

module.exports = {
  search,
};
