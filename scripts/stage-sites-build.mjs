import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const source = resolve(root, "out");
const target = resolve(root, "dist");

if (!target.startsWith(`${root}\\`) && !target.startsWith(`${root}/`)) {
  throw new Error(`Refusing to stage outside the project: ${target}`);
}

await rm(target, { recursive: true, force: true });
await mkdir(resolve(target, "server"), { recursive: true });
await cp(source, resolve(target, "static"), { recursive: true });
await mkdir(resolve(target, ".openai"), { recursive: true });
await writeFile(
  resolve(target, "server", "index.js"),
  `export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404) return response;
    const url = new URL(request.url);
    if (!url.pathname.includes(".")) {
      url.pathname = url.pathname.replace(/\\/$/, "") + "/index.html";
      return env.ASSETS.fetch(new Request(url, request));
    }
    return response;
  },
};
`,
  "utf8",
);
await writeFile(
  resolve(target, ".openai", "hosting.json"),
  await readFile(resolve(root, ".openai", "hosting.json"), "utf8"),
  "utf8",
);
