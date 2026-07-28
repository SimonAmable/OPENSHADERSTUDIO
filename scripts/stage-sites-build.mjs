import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const source = resolve(root, ".open-next");
const target = resolve(root, "dist");

if (!target.startsWith(`${root}\\`) && !target.startsWith(`${root}/`)) {
  throw new Error(`Refusing to stage outside the project: ${target}`);
}

await rm(target, { recursive: true, force: true });
await mkdir(resolve(target, "server"), { recursive: true });
await cp(source, resolve(target, "server"), { recursive: true });
await cp(resolve(source, "assets"), resolve(target, "static"), { recursive: true });
await mkdir(resolve(target, ".openai"), { recursive: true });
await writeFile(
  resolve(target, "server", "index.js"),
  'export { default } from "./worker.js";\n',
  "utf8",
);
await writeFile(
  resolve(target, ".openai", "hosting.json"),
  await readFile(resolve(root, ".openai", "hosting.json"), "utf8"),
  "utf8",
);
