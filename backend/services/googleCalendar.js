const { google } = require("googleapis");
const { randomUUID } = require("crypto");
const { readJson, writeJson } = require("../utils/db");

const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/calendar.events",
];

function getConfig() {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI,
  };
}

function ensureConfigured() {
  const { clientId, clientSecret, redirectUri } = getConfig();
  if (!clientId || !clientSecret || !redirectUri) {
    const err = new Error("Google integration not configured");
    err.code = "GOOGLE_NOT_CONFIGURED";
    throw err;
  }
}

function getOAuthClient() {
  const { clientId, clientSecret, redirectUri } = getConfig();
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

async function readTokenStore() {
  const data = await readJson("google_tokens");
  return Array.isArray(data) ? data : [];
}

async function writeTokenStore(tokens) {
  return writeJson("google_tokens", tokens);
}

async function getTokens(email) {
  const store = await readTokenStore();
  if (!store || !store.length) return null;
  const direct = store.find((entry) => entry.email === email);
  if (direct && direct.tokens) return direct;
  // Fallback to the primary connected workspace account
  return store[0] || null;
}

async function saveTokens(email, tokens) {
  const store = await readTokenStore();
  const idx = store.findIndex((entry) => entry.email === email);
  const existing = idx >= 0 ? store[idx].tokens || {} : {};
  const merged = { ...existing, ...tokens };
  if (!tokens.refresh_token && existing.refresh_token) {
    merged.refresh_token = existing.refresh_token;
  }
  const entry = { email, tokens: merged };
  if (idx >= 0) store[idx] = entry;
  else store.push(entry);
  await writeTokenStore(store);
  return entry;
}

function getAuthUrl(state) {
  ensureConfigured();
  const client = getOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
  });
}

async function exchangeCode(code) {
  ensureConfigured();
  const client = getOAuthClient();
  const { tokens } = await client.getToken(code);
  return tokens;
}

async function removeTokens(email) {
  const store = await readTokenStore();
  const next = store.filter((entry) => entry.email !== email);
  await writeTokenStore(next);
}

async function getAuthorizedClient(email) {
  ensureConfigured();
  const entry = await getTokens(email);
  if (!entry?.tokens) {
    const err = new Error("Google account not connected");
    err.code = "GOOGLE_NOT_CONNECTED";
    throw err;
  }
  const client = getOAuthClient();
  client.setCredentials(entry.tokens);
  try {
    await client.getAccessToken();
    await saveTokens(email, client.credentials);
    return client;
  } catch (err) {
    // If token is invalid (e.g. invalid_grant after client_secret change), remove it
    if (err.message?.includes("invalid_grant") || err.response?.data?.error === "invalid_grant") {
      await removeTokens(entry.email);
    }
    const authErr = new Error("Google account token expired or invalid. Please reconnect Google.");
    authErr.code = "GOOGLE_NOT_CONNECTED";
    throw authErr;
  }
}

function extractMeetLink(event) {
  if (event?.hangoutLink) return event.hangoutLink;
  const entryPoints = event?.conferenceData?.entryPoints || [];
  const video = entryPoints.find((e) => e.entryPointType === "video");
  return video?.uri || "";
}

async function createCalendarEvent({ email, title, description, start, end, attendees, timeZone }) {
  const auth = await getAuthorizedClient(email);
  const calendar = google.calendar({ version: "v3", auth });
  const res = await calendar.events.insert({
    calendarId: "primary",
    conferenceDataVersion: 1,
    sendUpdates: "all",
    requestBody: {
      summary: title,
      description,
      start: { dateTime: start, timeZone },
      end: { dateTime: end, timeZone },
      attendees: attendees.map((attendee) => ({ email: attendee })),
      conferenceData: {
        createRequest: {
          requestId: `sloreca-${randomUUID()}`,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: "email", minutes: 30 },
          { method: "popup", minutes: 10 },
        ],
      },
    },
  });

  return {
    eventId: res.data.id,
    meetLink: extractMeetLink(res.data),
  };
}

module.exports = {
  getAuthUrl,
  exchangeCode,
  saveTokens,
  getTokens,
  removeTokens,
  getAuthorizedClient,
  createCalendarEvent,
};
