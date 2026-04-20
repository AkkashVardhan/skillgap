import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.post("/api/analyse", async (req, res) => {
  const { role, userSkills, missingSkills } = req.body;

  if (!role) {
    return res.status(400).json({ error: "role is required" });
  }

  const prompt = `You are a senior career coach. A user wants to become a "${role}".
Current skills: ${(userSkills || []).join(", ") || "none"}
Missing skills: ${(missingSkills || []).join(", ") || "none — they have all required skills!"}

Reply ONLY with valid JSON, no markdown fences, no extra text:
{"verdict":"one honest sentence about their readiness (max 20 words)","readiness":<integer 0-100>,"strengths":["strength 1 (max 8 words)","strength 2 (max 8 words)","strength 3 (max 8 words)"],"roadmap":[{"skill":"skill name","priority":"high|medium|low","timeEstimate":"e.g. 2-3 weeks","resources":["Free resource 1","Free resource 2"]}],"tip":"one specific actionable career tip for this role (max 25 words)"}`;

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 1000,
        messages: [
          { role: "system", content: "You are a senior career coach. Always reply with valid JSON only, no markdown, no extra text." },
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Groq error:", err);
      return res.status(response.status).json({ error: "Groq API error", detail: err });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    return res.json(parsed);
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Internal server error", detail: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ SkillGap API proxy running on http://localhost:${PORT}`));