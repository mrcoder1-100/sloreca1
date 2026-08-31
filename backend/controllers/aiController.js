const { readJson } = require("../utils/db");
const aiService = require("../services/aiService");

/**
 * Helper to build authorized workspace context for a user
 */
async function getAuthorizedContext(user) {
  const [channels, messages, docs, tasks, projects, wiki, meetings] = await Promise.all([
    readJson("channels"),
    readJson("messages"),
    readJson("docs"),
    readJson("tasks"),
    readJson("projects"),
    readJson("wiki"),
    readJson("meetings"),
  ]);

  const userEmail = user?.email || "";
  const userName = user?.name || "You";

  // Filter channels user has access to (or all public channels)
  const accessibleChannels = channels.filter(
    (c) => !c.isPrivate || (c.members && (c.members.includes(userName) || c.members.includes(userEmail) || c.members.includes("You")))
  );
  const accessibleChannelIds = new Set(accessibleChannels.map((c) => c.id));

  // Filter messages in accessible channels
  const accessibleMessages = messages
    .filter((m) => accessibleChannelIds.has(m.channelId))
    .slice(-50)
    .map((m) => ({ channel: m.channelId, author: m.author, content: m.content, time: m.timestamp }));

  // Filter projects user is a member of or all workspace projects
  const accessibleProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status,
    progress: p.progress,
    deadline: p.deadline,
    owner: p.owner,
    members: p.members,
  }));

  // Tasks in accessible projects
  const accessibleTasks = tasks.map((t) => ({
    id: t.id,
    projectId: t.projectId,
    title: t.title,
    description: t.description,
    status: t.status,
    assignee: t.assignee,
  }));

  // Docs and Wiki
  const accessibleDocs = docs.map((d) => ({ id: d.id, title: d.title, content: d.content?.slice(0, 300) }));
  const accessibleWiki = wiki.map((w) => ({ id: w.id, title: w.title, content: w.content?.slice(0, 300) }));

  // Meetings
  const accessibleMeetings = meetings.map((m) => ({
    id: m.id,
    title: m.title,
    date: m.date,
    time: m.time,
    status: m.status,
    notes: m.notes,
    description: m.description,
  }));

  return {
    channels: accessibleChannels.map((c) => ({ id: c.id, name: c.name, description: c.description })),
    recentMessages: accessibleMessages,
    projects: accessibleProjects,
    tasks: accessibleTasks,
    docs: accessibleDocs,
    wiki: accessibleWiki,
    meetings: accessibleMeetings,
  };
}

/**
 * 1. Health / Connection test
 */
async function status(req, res) {
  try {
    const test = await aiService.testConnection();
    return res.json({ ok: true, provider: process.env.OPENAI_API_KEY ? "openai" : "gemini", test });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

/**
 * 2. Workplace Assistant Q&A
 */
async function chat(req, res) {
  const { query } = req.body || {};
  if (!query || !query.trim()) {
    return res.status(400).json({ error: "query is required" });
  }
  try {
    const context = await getAuthorizedContext(req.user);
    const result = await aiService.askAssistant({
      user: req.user || { name: "User" },
      query: query.trim(),
      context,
    });
    return res.json(result);
  } catch (err) {
    console.error("AI Chat Error:", err.message);
    return res.status(500).json({ error: err.message || "AI Assistant failed to generate response" });
  }
}

/**
 * 3. Automatic Task Extraction from Message
 */
async function extractTasks(req, res) {
  const { text, channelId } = req.body || {};
  if (!text || !text.trim()) {
    return res.status(400).json({ error: "text is required" });
  }
  try {
    const projects = await readJson("projects");
    const tasks = await aiService.extractTasks({
      text: text.trim(),
      channelContext: channelId,
      projectContext: projects.map((p) => ({ id: p.id, name: p.name })),
    });
    return res.json({ tasks });
  } catch (err) {
    console.error("AI Task Extraction Error:", err.message);
    return res.status(500).json({ error: err.message || "Failed to extract tasks" });
  }
}

/**
 * 4. Meeting Summarization & Action Item Extraction
 */
async function summarizeMeeting(req, res) {
  const { transcript, notes, title, meetingId } = req.body || {};
  if (!transcript && !notes) {
    return res.status(400).json({ error: "transcript or notes are required" });
  }
  try {
    const summary = await aiService.summarizeMeeting({ transcript, notes, title });
    return res.json(summary);
  } catch (err) {
    console.error("AI Meeting Summarizer Error:", err.message);
    return res.status(500).json({ error: err.message || "Failed to summarize meeting" });
  }
}

/**
 * 5. Semantic / Natural-Language Search
 */
async function search(req, res) {
  const q = String(req.query.q || req.body?.q || "").trim();
  if (q.length < 2) return res.json([]);
  try {
    const context = await getAuthorizedContext(req.user);
    const candidateItems = [
      ...context.recentMessages.map((m) => ({ id: m.channel, type: "Message", title: m.author, content: m.content })),
      ...context.docs.map((d) => ({ id: d.id, type: "Document", title: d.title, content: d.content })),
      ...context.wiki.map((w) => ({ id: w.id, type: "Wiki", title: w.title, content: w.content })),
      ...context.tasks.map((t) => ({ id: t.id, type: "Task", title: t.title, content: `${t.description || ""} Assignee: ${t.assignee}` })),
      ...context.projects.map((p) => ({ id: p.id, type: "Project", title: p.name, content: p.description })),
    ];
    const results = await aiService.semanticSearch({ query: q, items: candidateItems });
    return res.json(results);
  } catch (err) {
    console.error("AI Semantic Search Error:", err.message);
    return res.status(500).json({ error: err.message || "Semantic search failed" });
  }
}

/**
 * 6. Predictive Project Analytics & Insights
 */
async function projectInsights(req, res) {
  const { projectId } = req.params;
  try {
    const [projects, tasks] = await Promise.all([readJson("projects"), readJson("tasks")]);
    const project = projects.find((p) => p.id === projectId);
    if (!project) return res.status(404).json({ error: "Project not found" });

    const projectTasks = tasks.filter((t) => t.projectId === projectId);
    const insights = await aiService.analyzeProject({ project, tasks: projectTasks });
    return res.json(insights);
  } catch (err) {
    console.error("AI Project Analytics Error:", err.message);
    return res.status(500).json({ error: err.message || "Failed to generate project insights" });
  }
}

module.exports = {
  status,
  chat,
  extractTasks,
  summarizeMeeting,
  search,
  projectInsights,
};
