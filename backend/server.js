require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/auth");
const channelsRoutes = require("./routes/channels");
const messagesRoutes = require("./routes/messages");
const docsRoutes = require("./routes/docs");
const tasksRoutes = require("./routes/tasks");
const filesRoutes = require("./routes/files");
const meetingsRoutes = require("./routes/meetings");
const notificationsRoutes = require("./routes/notifications");
const projectsRoutes = require("./routes/projects");
const wikiRoutes = require("./routes/wiki");
const searchRoutes = require("./routes/search");
const { auth } = require("./middleware/auth");
const googleIntegrationsRoutes = require("./routes/googleIntegrations");
const aiRoutes = require("./routes/ai");
const meetingMemoryRoutes = require("./routes/meetingMemory");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: ["http://localhost:8080", "http://127.0.0.1:8080"],
  credentials: true,
}));
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/integrations/google", googleIntegrationsRoutes.publicRouter);

app.use("/api", auth);
app.use("/api/integrations/google", googleIntegrationsRoutes.protectedRouter);
app.use("/api/channels", channelsRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/docs", docsRoutes);
app.use("/api/tasks", tasksRoutes);
app.use("/api/files", filesRoutes);
app.use("/api/meetings/memory", meetingMemoryRoutes);
app.use("/api/meetings", meetingsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/projects", projectsRoutes);
app.use("/api/wiki", wikiRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/ai", aiRoutes);

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend running on http://localhost:${PORT}`);
});
