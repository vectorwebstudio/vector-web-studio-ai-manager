
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { execFileSync } from "node:child_process";

const today = new Date().toISOString().slice(0, 10);
const outputDir = path.join("output", today);
const contentPath = path.join(outputDir, "content.json");

if (!fs.existsSync(contentPath)) {
  throw new Error("content.json is missing. Run the content generator first.");
}

const content = JSON.parse(fs.readFileSync(contentPath, "utf8"));
fs.mkdirSync(outputDir, { recursive: true });

function escapeXml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&apos;"
  })[c]);
}

function wrapText(value, maxChars) {
  const words = String(value || "").split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (test.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }

  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function makeSvg(title, subtitle, number, width, height) {
  const isSquare = width === height;
  const titleSize = isSquare ? 76 : 88;
  const titleLines = wrapText(title, isSquare ? 21 : 19);
  const subtitleLines = wrapText(subtitle, isSquare ? 34 : 32);
  const titleStart = height * 0.43;
  const titleGap = titleSize * 1.18;

  const titleSvg = titleLines.map((line, i) =>
    `<text x="${width * 0.09}" y="${titleStart + i * titleGap}"
      fill="#fff1c9" font-size="${titleSize}"
      font-family="DejaVu Sans,Arial" font-weight="bold">
      ${escapeXml(line)}
    </text>`
  ).join("");

  const subtitleSvg = subtitleLines.map((line, i) =>
    `<text x="${width * 0.09}" y="${height * 0.76 + i * 42}"
      fill="#d8c8a5" font-size="30"
      font-family="DejaVu Sans,Arial">
      ${escapeXml(line)}
    </text>`
  ).join("");

  return `
  <svg xmlns="http://www.w3.org/2000/svg"
       width="${width}" height="${height}"
       viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff0b0"/>
        <stop offset="45%" stop-color="#d4a33d"/>
        <stop offset="100%" stop-color="#805316"/>
      </linearGradient>
      <radialGradient id="background">
        <stop offset="0%" stop-color="#302719"/>
        <stop offset="65%" stop-color="#11100d"/>
        <stop offset="100%" stop-color="#030303"/>
      </radialGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="9" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    <rect width="100%" height="100%" fill="url(#background)"/>

    <circle cx="${width * 0.83}" cy="${height * 0.23}"
      r="${width * 0.25}" fill="none"
      stroke="#bd9138" stroke-width="5"
      stroke-opacity=".65" filter="url(#glow)"/>

    <circle cx="${width * 0.83}" cy="${height * 0.23}"
      r="${width * 0.19}" fill="none"
      stroke="url(#gold)" stroke-width="3"
      stroke-opacity=".8"/>

    <circle cx="${width * 0.83}" cy="${height * 0.23}"
      r="${width * 0.12}" fill="none"
      stroke="#e6bd65" stroke-width="2"
      stroke-dasharray="12 16" opacity=".7"/>

    <path d="M 0 ${height * .88}
      Q ${width * .5} ${height * .70} ${width} ${height * .88}"
      fill="none" stroke="#b88a35" stroke-opacity=".22"
      stroke-width="3"/>

    <path d="M ${width * .09} ${height * .14}
      H ${width * .91}"
      stroke="url(#gold)" stroke-width="3"/>

    <text x="${width * .09}" y="${height * .105}"
      fill="url(#gold)" font-size="${isSquare ? 31 : 36}"
      font-family="DejaVu Sans,Arial" letter-spacing="5">
      VECTOR WEB STUDIO
    </text>

    <text x="${width * .09}" y="${height * .23}"
      fill="#d6a849" font-size="30"
      font-family="DejaVu Sans,Arial" letter-spacing="4">
      0${number} / 04
    </text>

    <rect x="${width * .09}" y="${height * .29}"
      width="${width * .18}" height="7"
      rx="3" fill="url(#gold)" filter="url(#glow)"/>

    ${titleSvg}
    ${subtitleSvg}

    <path d="M ${width * .09} ${height * .91}
      H ${width * .91}"
      stroke="#b88a35" stroke-opacity=".5"/>

    <text x="${width * .09}" y="${height * .95}"
      fill="#c9a35a" font-size="25"
      font-family="DejaVu Sans,Arial">
      vectorwebstudio.netlify.app
    </text>
  </svg>`;
}

async function createGraphic(file, title, subtitle, number, width, height) {
  const svg = makeSvg(title, subtitle, number, width, height);
  await sharp(Buffer.from(svg)).png().toFile(file);
}

async function main() {
  console.log("Creating premium Vector Web Studio graphics...");

  const scenes = [
    [content.reel_hook, content.scene_1],
    [content.reel_topic, content.scene_2],
    ["Build a stronger digital presence", content.scene_3],
    [content.call_to_action, content.scene_4]
  ];

  const images = [];

  for (let i = 0; i < scenes.length; i++) {
    const file = path.join(outputDir, `scene-${i + 1}.png`);
    await createGraphic(
      file, scenes[i][0], scenes[i][1], i + 1, 1080, 1920
    );
    images.push(file);
  }

  await createGraphic(
    path.join(outputDir, "instagram-post.png"),
    content.post_headline,
    content.post_description,
    1,
    1080,
    1080
  );

  console.log("Graphics created. Rendering animated Reel...");

  const args = [];

  for (const image of images) {
    args.push("-i", image);
  }

  const filters = [];

  for (let i = 0; i < 4; i++) {
    filters.push(
      `[${i}:v]zoompan=` +
      `z='min(zoom+0.0008,1.08)':` +
      `x='iw/2-(iw/zoom/2)':` +
      `y='ih/2-(ih/zoom/2)':` +
      `d=120:s=1080x1920:fps=30,setsar=1[v${i}]`
    );
  }

  filters.push(
    "[v0][v1][v2][v3]concat=n=4:v=1:a=0[outv]"
  );

  args.push(
    "-filter_complex", filters.join(";"),
    "-map", "[outv]",
    "-frames:v", "480",
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "20",
    "-pix_fmt", "yuv420p",
    "-r", "30",
    "-movflags", "+faststart",
    "-y",
    path.join(outputDir, "instagram-reel.mp4")
  );

  execFileSync("ffmpeg", args, { stdio: "inherit" });

  console.log("SUCCESS!");
  console.log("Reel: approximately 16 seconds");
  console.log("Post: instagram-post.png");
}

main().catch(error => {
  console.error("Graphics generation failed:", error);
  process.exit(1);
});

