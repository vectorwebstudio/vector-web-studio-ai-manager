
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { execFileSync } from "node:child_process";

const today = new Date().toISOString().slice(0, 10);
const outputDir = path.join("output", today);
const contentPath = path.join(outputDir, "content.json");

if (!fs.existsSync(contentPath)) {
  throw new Error("Please generate content.json first!");
}

const content = JSON.parse(fs.readFileSync(contentPath, "utf8"));

fs.mkdirSync(outputDir, { recursive: true });

function escapeXml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;"
  })[char]);
}

function makeSvg(title, subtitle, number, width, height) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg"
       width="${width}" height="${height}"
       viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff0ad"/>
        <stop offset="50%" stop-color="#c99a36"/>
        <stop offset="100%" stop-color="#805817"/>
      </linearGradient>
      <radialGradient id="bg">
        <stop offset="0%" stop-color="#29231a"/>
        <stop offset="100%" stop-color="#050505"/>
      </radialGradient>
    </defs>

    <rect width="100%" height="100%" fill="url(#bg)"/>
    <circle cx="${width * 0.82}" cy="${height * 0.18}"
            r="${width * 0.23}" fill="none"
            stroke="#9b762d" stroke-opacity=".25" stroke-width="2"/>
    <circle cx="${width * 0.82}" cy="${height * 0.18}"
            r="${width * 0.18}" fill="none"
            stroke="#9b762d" stroke-opacity=".15" stroke-width="2"/>

    <text x="${width * 0.08}" y="${height * 0.09}"
          fill="url(#gold)" font-size="${width * 0.035}"
          font-family="Arial" letter-spacing="5">
      VECTOR WEB STUDIO
    </text>

    <path d="M ${width * 0.08} ${height * 0.13}
             H ${width * 0.92}"
          stroke="#b68b39" stroke-opacity=".6"/>

    <text x="${width * 0.08}" y="${height * 0.30}"
          fill="#c69a43" font-size="${width * 0.045}"
          font-family="Arial">0${number} / 04</text>

    <foreignObject x="${width * 0.08}" y="${height * 0.36}"
                   width="${width * 0.84}" height="${height * 0.34}">
      <div xmlns="http://www.w3.org/1999/xhtml"
           style="color:#f7e6bc;font-family:Arial;
                  font-size:${width * 0.085}px;
                  font-weight:bold;line-height:1.2;
                  overflow-wrap:break-word;">
        ${escapeXml(title)}
      </div>
    </foreignObject>

    <foreignObject x="${width * 0.08}" y="${height * 0.72}"
                   width="${width * 0.84}" height="${height * 0.16}">
      <div xmlns="http://www.w3.org/1999/xhtml"
           style="color:#d2c8b5;font-family:Arial;
                  font-size:${width * 0.035}px;
                  line-height:1.5;">
        ${escapeXml(subtitle)}
      </div>
    </foreignObject>

    <text x="${width * 0.08}" y="${height * 0.94}"
          fill="#c69a43" font-size="${width * 0.027}"
          font-family="Arial">
      vectorwebstudio.netlify.app
    </text>
  </svg>`;
}

async function main() {
  console.log("Creating Vector Web Studio graphics...");

  const scenes = [
    [content.reel_hook, content.scene_1],
    [content.reel_topic, content.scene_2],
    ["Build a stronger digital presence", content.scene_3],
    [content.call_to_action, content.scene_4]
  ];

  const inputs = [];

  for (let i = 0; i < scenes.length; i++) {
    const imagePath = path.join(outputDir, `scene-${i + 1}.png`);

    const svg = makeSvg(
      scenes[i][0],
      scenes[i][1],
      i + 1,
      1080,
      1920
    );

    await sharp(Buffer.from(svg)).png().toFile(imagePath);
    inputs.push(imagePath);
  }

  const postSvg = makeSvg(
    content.post_headline,
    content.post_description,
    1,
    1080,
    1080
  );

  await sharp(Buffer.from(postSvg))
    .png()
    .toFile(path.join(outputDir, "instagram-post.png"));

  const args = [];

  for (const file of inputs) {
    args.push("-loop", "1", "-t", "4", "-i", file);
  }

  args.push(
    "-filter_complex",
    "[0:v]scale=1080:1920,zoompan=z='min(zoom+0.0005,1.06)':d=120:s=1080x1920:fps=30[v0];" +
    "[1:v]scale=1080:1920,zoompan=z='min(zoom+0.0005,1.06)':d=120:s=1080x1920:fps=30[v1];" +
    "[2:v]scale=1080:1920,zoompan=z='min(zoom+0.0005,1.06)':d=120:s=1080x1920:fps=30[v2];" +
    "[3:v]scale=1080:1920,zoompan=z='min(zoom+0.0005,1.06)':d=120:s=1080x1920:fps=30[v3];" +
    "[v0][v1][v2][v3]concat=n=4:v=1:a=0[outv]",
    "-map", "[outv]",
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-r", "30",
    "-movflags", "+faststart",
    path.join(outputDir, "instagram-reel.mp4")
  );

  execFileSync("ffmpeg", args, { stdio: "inherit" });

  console.log("Instagram Reel created!");
  console.log("Instagram Post created!");
}

main().catch(error => {
  console.error("Graphics generation failed:", error);
  process.exit(1);
});
