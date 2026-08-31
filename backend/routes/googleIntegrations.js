const express = require("express");
const jwt = require("jsonwebtoken");
const { getAuthUrl, exchangeCode, saveTokens, getTokens } = require("../services/googleCalendar");
const { JWT_SECRET } = require("../middleware/auth");

const publicRouter = express.Router();
const protectedRouter = express.Router();

protectedRouter.get("/status", async (req, res) => {
  const email = req.user?.email;
  if (!email) return res.status(400).json({ connected: false });
  const entry = await getTokens(email);
  return res.json({ connected: Boolean(entry?.tokens) });
});

protectedRouter.get("/connect", (req, res) => {
  const email = req.user?.email;
  if (!email) return res.status(400).json({ error: "Missing user" });
  const state = jwt.sign({ email }, JWT_SECRET, { expiresIn: "15m" });
  const url = getAuthUrl(state);
  return res.json({ url });
});

publicRouter.get("/callback", async (req, res) => {
  const { code, state, error } = req.query;
  if (error) return res.status(400).send(`Google OAuth error: ${error}`);
  if (!code || !state) return res.status(400).send("Missing code or state");
  try {
    const payload = jwt.verify(String(state), JWT_SECRET);
    const email = payload?.email;
    if (!email) return res.status(400).send("Invalid state");
    const tokens = await exchangeCode(String(code));
    await saveTokens(email, tokens);
    const redirect = process.env.GOOGLE_REDIRECT_SUCCESS || "http://localhost:8080/meetings?google=connected";
    return res.redirect(redirect);
  } catch (err) {
    return res.status(400).send("Failed to connect Google account");
  }
});

module.exports = {
  publicRouter,
  protectedRouter,
};
