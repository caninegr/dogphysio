// Weekly health check for the contact form, triggered by a Vercel Cron Job
// (see "crons" in vercel.json). It submits a clearly labelled test message to
// the real /api/contact endpoint, so the whole path (endpoint + Postmark) is
// exercised and a test email lands in the contact inbox.
//
// Optional environment variable:
//   CRON_SECRET – if set, Vercel sends it as "Authorization: Bearer <secret>"
//                 and this function rejects any call without it.

const SITE_URL = process.env.SITE_URL || "https://www.dogphysio.gr";

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const date = new Date().toLocaleDateString("el-GR", {
    timeZone: "Europe/Athens",
  });

  let response;
  try {
    response = await fetch(`${SITE_URL}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `ΕΒΔΟΜΑΔΙΑΙΑ ΔΟΚΙΜΗ ${date}`,
        petname: "Test",
        petage: "-",
        pettype: "Σκύλος",
        email: "test@example.com",
        projectGoal:
          "Αυτόματο εβδομαδιαίο δοκιμαστικό μήνυμα. Αν το βλέπεις, η φόρμα επικοινωνίας λειτουργεί κανονικά. Μπορείς να το αγνοήσεις.",
        vetname: "",
        mobile: "0000000000",
      }),
    });
  } catch (err) {
    console.error("Weekly contact test: request failed", err);
    return res.status(502).json({ ok: false, error: "Contact endpoint unreachable" });
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Weekly contact test: failed", response.status, detail);
    return res.status(502).json({ ok: false, status: response.status });
  }

  return res.status(200).json({ ok: true });
};
