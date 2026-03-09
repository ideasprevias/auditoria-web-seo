import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "50kb" }));

// ─── Health check ───
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", engine: "gemini", timestamp: new Date().toISOString() });
});

// ─── Proxy: receives prompt, forwards to Gemini, returns normalized response ───
app.post("/api/audit", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY no configurada en el servidor. Revisa tu archivo .env" });
  }

  const { prompt, model } = req.body;

  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Falta el campo 'prompt' (string)." });
  }

  // Model selection — default to gemini-2.0-flash (fast + capable)
  const geminiModel = model || process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;

  // ── Build request with optional Google Search grounding ──
  const useSearch = req.body.useSearch !== false; // enabled by default

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 8192,
    },
  };

  // Enable Google Search grounding so Gemini can visit/check the target URL
  if (useSearch) {
    requestBody.tools = [{ google_search: {} }];
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    // ── Handle Gemini errors ──
    if (!response.ok || data.error) {
      const msg = data.error?.message || `Gemini API error: HTTP ${response.status}`;
      console.error("Gemini error:", msg);
      return res.status(response.status || 502).json({ error: msg });
    }

    // ── Extract text from Gemini response ──
    const candidates = data.candidates || [];
    if (candidates.length === 0) {
      return res.status(502).json({ error: "Gemini devolvió 0 candidates." });
    }

    const parts = candidates[0].content?.parts || [];
    const text = parts.map((p) => p.text || "").join("\n");

    if (!text.trim()) {
      return res.status(502).json({
        error: "Respuesta vacía de Gemini. finishReason: " + (candidates[0].finishReason || "unknown"),
      });
    }

    // ── Return normalized format (same shape the frontend expects) ──
    res.json({
      content: [{ type: "text", text }],
      model: geminiModel,
      stop_reason: candidates[0].finishReason || "STOP",
    });
  } catch (err) {
    console.error("Proxy error:", err.message);
    res.status(502).json({ error: "No se pudo conectar con Gemini: " + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n  ✓ Servidor proxy Gemini corriendo en http://localhost:${PORT}`);
  console.log(`  ✓ Modelo: ${process.env.GEMINI_MODEL || "gemini-2.0-flash"}\n`);
});
