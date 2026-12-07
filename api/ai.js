module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const apiKey = process.env.GEMINI_API_KEY;
  const defaultModel = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      configured: !!apiKey,
      model: defaultModel,
      message: apiKey
        ? "Backend StudyHub ativo e GEMINI_API_KEY configurada!"
        : "Backend ativo, mas falta adicionar GEMINI_API_KEY na Vercel."
    });
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido." });
  if (!apiKey) {
    return res.status(503).json({
      errorCode: "NO_SERVER_KEY",
      error: "Configure a variável GEMINI_API_KEY na Vercel e faça Redeploy."
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const allowed = ["gemini-4-hydrogen", "gemini-4-neon", "gemini-3.5-flash-lite", "gemini-3.8-flash"];
    const model = allowed.includes(body.model) ? body.model : defaultModel;
    const contents = Array.isArray(body.contents) ? body.contents : [];
    if (!contents.length) return res.status(400).json({ error: "Nenhuma mensagem enviada." });

    const payload = { contents };
    if (body.systemInstruction) payload.system_instruction = { parts: [{ text: String(body.systemInstruction) }] };
    if (body.useUrlContext) payload.tools = [{ url_context: {} }];

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(payload)
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data?.error?.message || `Erro na IA (${r.status})` });

    const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("\n").trim();
    return res.status(200).json({ text });
  } catch (err) {
    return res.status(500).json({ error: "Erro no servidor: " + err.message });
  }
};
