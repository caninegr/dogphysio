// Vercel serverless function: receives the contact form and sends it via Postmark.
// Required environment variables (set in Vercel → Project → Settings → Environment Variables):
//   POSTMARK_SERVER_TOKEN  – Server API token of the Postmark server
//   CONTACT_FROM_EMAIL     – sender address; must be a verified Sender Signature / domain in Postmark
//   CONTACT_TO_EMAIL       – where form submissions are delivered
// Optional:
//   POSTMARK_MESSAGE_STREAM – defaults to "outbound"

const FIELDS = [
  { key: "name", label: "Όνομα", required: true, max: 200 },
  { key: "petname", label: "Όνομα κατοικίδιου", required: true, max: 200 },
  { key: "petage", label: "Ηλικία", required: true, max: 100 },
  { key: "pettype", label: "Είδος", required: true, max: 100 },
  { key: "email", label: "Email", required: true, max: 320 },
  { key: "projectGoal", label: "Περιγραφή προβλήματος", required: true, max: 5000 },
  { key: "vetname", label: "Κτηνίατρος", required: false, max: 200 },
  { key: "mobile", label: "Κινητό", required: true, max: 50 },
];

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

const escapeHtml = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const oneLine = (s) => s.replace(/[\r\n]+/g, " ");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { POSTMARK_SERVER_TOKEN, CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL } =
    process.env;
  if (!POSTMARK_SERVER_TOKEN || !CONTACT_FROM_EMAIL || !CONTACT_TO_EMAIL) {
    console.error("Contact form: missing Postmark environment variables");
    return res.status(500).json({ error: "Server not configured" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  if (!body || typeof body !== "object") {
    return res.status(400).json({ error: "Invalid request body" });
  }

  const values = {};
  for (const { key, required, max } of FIELDS) {
    const value = typeof body[key] === "string" ? body[key].trim() : "";
    if (required && !value) {
      return res.status(400).json({ error: `Missing field: ${key}` });
    }
    if (value.length > max) {
      return res.status(400).json({ error: `Field too long: ${key}` });
    }
    values[key] = value;
  }
  if (!EMAIL_RE.test(values.email)) {
    return res.status(400).json({ error: "Invalid email" });
  }

  const textBody = FIELDS.map(
    ({ key, label }) => `${label}: ${values[key] || "-"}`
  ).join("\n");

  const rows = FIELDS.map(
    ({ key, label }, i) =>
      `<tr style="background:${i % 2 ? "#f2f3f4" : "#ffffff"}">` +
      `<td style="padding:6px 10px;font-weight:600;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
      `<td style="padding:6px 10px;white-space:pre-wrap">${escapeHtml(values[key] || "-")}</td>` +
      `</tr>`
  ).join("");
  const htmlBody =
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#222">` +
    `<p>Νέο μήνυμα από τη φόρμα επικοινωνίας του dogphysio.gr:</p>` +
    `<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%;max-width:640px">${rows}</table>` +
    `</div>`;

  let pmResponse;
  try {
    pmResponse = await fetch("https://api.postmarkapp.com/email", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Postmark-Server-Token": POSTMARK_SERVER_TOKEN,
      },
      body: JSON.stringify({
        From: CONTACT_FROM_EMAIL,
        To: CONTACT_TO_EMAIL,
        ReplyTo: values.email,
        Subject: oneLine(
          `Φόρμα επικοινωνίας: ${values.name} (${values.petname})`
        ),
        TextBody: textBody,
        HtmlBody: htmlBody,
        MessageStream: process.env.POSTMARK_MESSAGE_STREAM || "outbound",
      }),
    });
  } catch (err) {
    console.error("Contact form: Postmark request failed", err);
    return res.status(502).json({ error: "Email service unreachable" });
  }

  if (!pmResponse.ok) {
    const detail = await pmResponse.text().catch(() => "");
    console.error("Contact form: Postmark error", pmResponse.status, detail);
    return res.status(502).json({ error: "Email could not be sent" });
  }

  return res.status(200).json({ ok: true });
};
