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

const LOGO_URL =
  "https://www.dogphysio.gr/assets/img/root/dogphysio_logo_120px_height.png";

// Friendly, centred email that reads as a short letter from the pet owner.
const renderHtml = (v) => {
  const val = (s) =>
    `<span style="color:#2e6da4;white-space:pre-wrap">${escapeHtml(s)}</span>`;
  const link = (href, text) =>
    `<a href="${escapeHtml(href)}" style="color:#2e6da4">${escapeHtml(text)}</a>`;
  const p = (html) =>
    `<p style="margin:0 0 22px;font-size:20px;line-height:1.5">${html}</p>`;

  const parts = [
    `<img src="${LOGO_URL}" width="80" height="120" alt="DOGPHYSIO" style="display:block;margin:0 auto 28px;border:0">`,
    `<h1 style="margin:0 0 22px;font-size:28px;font-weight:normal;line-height:1.3">Γεια σου Στέλλα,</h1>`,
    p("Επικοινωνώ μαζί σου μέσω της φόρμας στην ιστοσελίδα σου."),
    p(
      `Ονομάζομαι: <strong>${val(v.name)}</strong><br>` +
        `και σου γράφω εκ μέρους του/της ${val(v.petname)}.`
    ),
    p(`Είναι ${val(v.pettype)}, ηλικίας ${val(v.petage)}.`),
    p(`Το πρόβλημα μας είναι:<br>${val(v.projectGoal)}`),
  ];
  if (v.vetname) {
    parts.push(p(`και ο/η κτηνίατρος μας είναι ο/η ${val(v.vetname)}.`));
  }
  parts.push(
    p(
      `Σε παρακαλώ επικοινώνησε μαζί μου στο: ${link(
        `tel:${v.mobile.replace(/[^+\d]/g, "")}`,
        v.mobile
      )}<br>` + `ή στο email: ${link(`mailto:${v.email}`, v.email)}.`
    ),
    `<p style="margin:0;font-size:28px;line-height:1.3">Ευχαριστώ!</p>`
  );

  return (
    `<div style="background:#ffffff;padding:32px 16px">` +
    `<div style="max-width:640px;margin:0 auto;text-align:center;color:#222222;` +
    `font-family:'Trebuchet MS',Verdana,Arial,sans-serif">` +
    parts.join("") +
    `</div></div>`
  );
};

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

  const htmlBody = renderHtml(values);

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
