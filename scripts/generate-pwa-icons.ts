import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

// Get __dirname equivalent in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOGO_PATH = path.resolve(__dirname, "../public/assets/logo.png");
const OUT_192 = path.resolve(__dirname, "../public/icon-192.png");
const OUT_512 = path.resolve(__dirname, "../public/icon-512.png");

async function generateIcon(size: number, outputPath: string) {
  // Create a solid background image with zinc-950 (#09090b)
  const bg = sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 9, g: 9, b: 11, alpha: 1 }
    }
  });

  // Resize logo. The logo takes 75% of the canvas size
  const logoSize = Math.round(size * 0.75);
  const resizedLogo = await sharp(LOGO_PATH)
    .resize(logoSize, logoSize, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .toBuffer();

  // Composite logo over background
  await bg
    .composite([{ input: resizedLogo, gravity: "center" }])
    .png()
    .toFile(outputPath);

  console.log(`Generated PWA icon: ${outputPath} (${size}x${size})`);
}

async function main() {
  try {
    await generateIcon(192, OUT_192);
    await generateIcon(512, OUT_512);
    console.log("PWA Icons generation complete!");
  } catch (error) {
    console.error("Error generating icons:", error);
    process.exit(1);
  }
}

main();
