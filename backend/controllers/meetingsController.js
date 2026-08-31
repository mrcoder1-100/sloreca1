const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");
const { createCalendarEvent } = require("../services/googleCalendar");
const { createMeetingNotifications } = require("./notificationsController");

async function list(req, res) {
  const meetings = await readJson("meetings");
  return res.json(meetings);
}

async function create(req, res) {
  const {
    channelId,
    title,
    date,
    time,
    duration = 30,
    description = "",
    attendees = [],
    notes = "",
    status = "upcoming",
    timeZone = "UTC",
  } = req.body || {};
  if (!title || !date || !time) return res.status(400).json({ error: "title, date, and time are required" });
  if (!Array.isArray(attendees) || attendees.length === 0) {
    return res.status(400).json({ error: "attendees are required" });
  }
  const start = new Date(`${date}T${time}`);
  if (Number.isNaN(start.getTime())) {
    return res.status(400).json({ error: "invalid date or time" });
  }
  const end = new Date(start.getTime() + Number(duration) * 60 * 1000);
  let meetLink = "";
  let calendarEventId = "";
  try {
    const calendar = await createCalendarEvent({
      email: req.user?.email,
      title,
      description,
      start: start.toISOString(),
      end: end.toISOString(),
      attendees,
      timeZone,
    });
    meetLink = calendar?.meetLink || "https://meet.google.com/new";
    calendarEventId = calendar?.eventId || "";
  } catch (err) {
    console.warn("Google Calendar sync fallback:", err.message);
    meetLink = `https://meet.google.com/new`;
  }
  const meetings = await readJson("meetings");
  const newMeeting = {
    id: `mt-${randomUUID().slice(0, 8)}`,
    channelId,
    title,
    date,
    time,
    duration,
    description,
    meetLink,
    calendarEventId,
    organizer: req.user?.email || "",
    timeZone,
    attendees,
    notes,
    status,
  };
  meetings.push(newMeeting);
  await writeJson("meetings", meetings);
  await createMeetingNotifications({ attendees, title, date, time, meetingId: newMeeting.id });
  return res.status(201).json(newMeeting);
}

async function update(req, res) {
  const { id } = req.params;
  const updates = req.body || {};
  const meetings = await readJson("meetings");
  const idx = meetings.findIndex((m) => m.id === id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  meetings[idx] = { ...meetings[idx], ...updates };
  await writeJson("meetings", meetings);
  return res.json(meetings[idx]);
}

async function remove(req, res) {
  const { id } = req.params;
  const meetings = await readJson("meetings");
  const next = meetings.filter((m) => m.id !== id);
  if (next.length === meetings.length) return res.status(404).json({ error: "Not found" });
  await writeJson("meetings", next);
  return res.status(204).end();
}

module.exports = {
  list,
  create,
  update,
  remove,
};
