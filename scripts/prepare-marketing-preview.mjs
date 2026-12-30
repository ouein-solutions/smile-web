import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const source = path.resolve(process.argv[2] ?? "../marketing-v2-reference");
const destination = path.resolve("public/images/marketing");
const html = await readFile(path.join(source, "Ouein Landing Page - Landing page.html"), "utf8");
const manifestSource = html.match(/<script type="__bundler\/manifest">\s*([\s\S]*?)<\/script>/)?.[1];
if (!manifestSource) throw new Error("The reference HTML does not contain its image manifest.");
const manifest = JSON.parse(manifestSource);

const pairs = [
  ["1a.webp", "1b.jpeg"],
  ["4A.jpeg", "4B.jpeg"],
  ["2A.jpeg", "2B.jpeg"],
  ["5B.jpeg", "5A.jpeg"],
  ["3A.jpeg", "3B.jpeg"],
  ["b18cdcf9-cecc-4e60-b91b-2fdfd0db76c7", "56617546-206d-4115-92de-f3a4ab2e9c7b"]
];

await mkdir(destination, { recursive: true });
await Promise.all(pairs.flatMap((pair, index) => pair.map(async (asset, side) => {
  const file = manifest[asset]?.data ? Buffer.from(manifest[asset].data, "base64") : path.join(source, asset);
  await sharp(file).rotate().resize({ width: 1440, withoutEnlargement: true }).toColourspace("srgb").webp({ quality: 87 })
    .toFile(path.join(destination, `case-${index + 1}-${side === 0 ? "before" : "after"}.webp`));
})));
console.log(`Prepared ${pairs.length} approved comparison pairs in public/images/marketing.`);