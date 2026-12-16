import { randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, writeFileSync } from "node:fs";

const [, , requestedBump, ...description] = process.argv;
const bump = ["patch", "minor", "major"].find((option) => option === requestedBump);

if (!bump) {
  console.error('Usage: npm run changeset -- <patch|minor|major> ["description"]');
  process.exit(1);
}

const directory = ".changeset";
const filename = `${directory}/${randomUUID()}.${bump}.md`;
const summary = description.join(" ").trim();
const heading = `# ${bump[0].toUpperCase()}${bump.slice(1)} version bump`;
mkdirSync(directory, { recursive: true });
if (!lstatSync(directory).isDirectory()) {
  throw new Error("The .changeset path must be a directory inside the repository.");
}
writeFileSync(filename, summary ? `${heading}\n\n${summary}\n` : `${heading}\n`, { flag: "wx" });
console.log(`Created ${filename}`);
