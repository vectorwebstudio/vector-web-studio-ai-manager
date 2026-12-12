
import { GoogleGenAI } from "@google/genai";
import fs from "node:fs";
import path from "node:path";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing!");
}

const ai = new GoogleGenAI({ apiKey });

const prompt = `
You are the professional social media manager of Vector Web Studio.

Brand:
Name: Vector Web Studio
Instagram: @vector.web.studio
Website: https://vectorwebstudio.netlify.app

Brand identity:
- Premium black and metallic gold.
- Luxury digital agency aesthetic.
- Modern typography.
- Professional motion graphics.

Create original Instagram content for today.

Return ONLY valid JSON with these fields:

{
  "reel_topic": "Original reel topic",
  "reel_hook": "Attention-grabbing opening",
  "reel_script": "Complete short video script",
  "scene_1": "Visual description",
  "scene_2": "Visual description",
  "scene_3": "Visual description",
  "scene_4": "Visual description",
  "reel_caption": "Instagram reel caption",
  "reel_hashtags": "#hashtags",
  "post_headline": "Instagram post headline",
  "post_description": "Post text",
  "post_caption": "Instagram post caption",
  "post_hashtags": "#hashtags",
  "call_to_action": "Contact Vector Web Studio"
}

Make the content original, professional and useful.
Focus on website design, web development, SEO and AI.
Avoid repeating generic marketing ideas.
`;

async function main() {
  console.log("Starting Vector Web Studio AI Manager...");

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt
  });

  const responseText = response.text;

  if (!responseText) {
    throw new Error("Gemini returned an empty response.");
  }

  const result = responseText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const content = JSON.parse(result);

  const today = new Date().toISOString().slice(0, 10);
  const outputDir = path.join("output", today);

  fs.mkdirSync(outputDir, { recursive: true });

  fs.writeFileSync(
    path.join(outputDir, "content.json"),
    JSON.stringify(content, null, 2)
  );

  fs.writeFileSync(
    path.join(outputDir, "captions.txt"),
    [
      "REEL CAPTION",
      content.reel_caption,
      content.reel_hashtags,
      "",
      "POST CAPTION",
      content.post_caption,
      content.post_hashtags
    ].join("\n")
  );

  console.log("Daily content generated successfully!");
  console.log("Saved in:", outputDir);
}

main().catch(error => {
  console.error("AI Manager Error:", error);
  process.exit(1);
});
