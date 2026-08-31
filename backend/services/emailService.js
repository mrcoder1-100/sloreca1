const { Resend } = require("resend");

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.RESEND_FROM || "onboarding@resend.dev";
const appUrl = process.env.APP_URL || "http://localhost:8080";

let resend = null;
if (apiKey) {
  resend = new Resend(apiKey);
}

async function sendChannelInvites({ invites, channel, inviter }) {
  if (!resend || !invites || invites.length === 0) return;
  const unique = Array.from(new Set(invites));
  const subject = `You’re invited to join #${channel.name} on Sloreca`;
  const html = `
    <p>${inviter || "A teammate"} invited you to join the channel <strong>#${channel.name}</strong>.</p>
    <p>${channel.description || ""}</p>
    <p><a href="${appUrl}/channels/${channel.id}">Open channel</a></p>
  `;
  await resend.emails.send({
    from,
    to: unique,
    subject,
    html,
  });
}

module.exports = {
  sendChannelInvites,
};
