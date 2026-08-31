const express = require("express");
const {
  status,
  chat,
  extractTasks,
  summarizeMeeting,
  search,
  projectInsights,
} = require("../controllers/aiController");

const router = express.Router();

router.get("/status", status);
router.post("/chat", chat);
router.post("/extract-tasks", extractTasks);
router.post("/summarize-meeting", summarizeMeeting);
router.get("/search", search);
router.post("/search", search);
router.get("/projects/:projectId/insights", projectInsights);

module.exports = router;
