
import { GoogleGenAI } from "@google/genai";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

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

Style:
Premium black and metallic gold.
Luxury digital agency aesthetic.
Modern typography and professional motion graphics.

Create original Instagram content for today.

Return ONLY valid JSON with these fields:

{
  "reel_topic": "Original reel topic",
  "reel_hook": "Attention-grabbing opening",
  "reel_script": "Complete short video script",
  "scene_1": "Short visual description",
  "scene_2": "Short visual description",
  "scene_3": "Short visual description",
  "scene_4": "Short visual description",
  "reel_caption": "Instagram reel caption",
  "reel_hashtags": "#hashtags",
  "post_headline": "Instagram post headline",
  "post_description": "Post text",
  "post_caption": "Instagram post caption",
  "post_hashtags": "#hashtags",
  "call_to_action": "Contact Vector Web Studio"
}

Focus on website design, web development, SEO and AI.
Make the content original and professional.
Keep scene descriptions short and suitable for animated graphics.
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

  console.log("Text content generated successfully!");

  console.log("Starting video and image generator...");

  execFileSync("node", ["src/video.js"], {
    stdio: "inherit"
  });

  console.log("Daily content generation completed!");
}

main().catch(error => {
  console.error("AI Manager Error:", error);
  process.exit(1);
});

  
