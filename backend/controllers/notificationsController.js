const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");

async function list(req, res) {
  const email = req.user?.email;
  if (!email) return res.json([]);
  const notifications = await readJson("notifications");
  return res.json(notifications.filter((n) => n.email === email));
}

async function markRead(req, res) {
  const email = req.user?.email;
  const { id } = req.params;
  const updates = req.body || {};
  const notifications = await readJson("notifications");
  const idx = notifications.findIndex((n) => n.id === id && n.email === email);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  notifications[idx] = { ...notifications[idx], ...updates };
  await writeJson("notifications", notifications);
  return res.json(notifications[idx]);
}

async function createMeetingNotifications({ attendees, title, date, time, meetingId }) {
  const notifications = await readJson("notifications");
  const timestamp = new Date().toISOString();
  const unique = Array.from(new Set(attendees));
  unique.forEach((email) => {
    notifications.push({
      id: `n-${randomUUID().slice(0, 8)}`,
      email,
      type: "meeting",
      title: `Meeting scheduled: ${title}`,
      description: `${date} at ${time}`,
      timestamp,
      read: false,
      meetingId,
    });
  });
  await writeJson("notifications", notifications);
}

module.exports = {
  list,
  markRead,
  createMeetingNotifications,
};
