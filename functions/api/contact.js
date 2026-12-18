export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  // Honeypot antyspamowy
  if (typeof payload.website === "string" && payload.website.trim() !== "") {
    return jsonResponse({ ok: true }, 200);
  }

  const email = String(payload.email || "").trim();
  const topic = String(payload.topic || "").trim();
  const message = String(payload.message || "").trim();
  const lang = payload.lang === "en" ? "en" : "pl";

  if (!email || !email.includes("@") || !message) {
    return jsonResponse({ error: "Missing required fields" }, 400);
  }

  if (env.RESEND_API_KEY && env.CONTACT_TO) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM || "GK Management <noreply@gkmanagement.eu>",
        to: [env.CONTACT_TO],
        reply_to: email,
        subject: `[CS][${lang.toUpperCase()}] ${topic || "Zapytanie"}`,
        text: `Od: ${email}\nObszar: ${topic}\nJęzyk: ${lang}\n\n${message}`
      })
    });

    if (!res.ok) {
      return jsonResponse({ error: "Upstream mail error" }, 502);
    }
  }

  return jsonResponse({ ok: true }, 200);
}

function jsonResponse(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
