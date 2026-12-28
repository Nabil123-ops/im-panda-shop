import { readFile, writeFile } from "node:fs/promises";
import ts from "typescript";

// Nitro returns matching static assets before its server entry runs. Apply the
// same media checks at the outer Worker entry for the shop's artwork.
const configPath = ".output/server/wrangler.json";
const config = JSON.parse(await readFile(configPath, "utf8"));
if (config.main !== "index.mjs" || config.assets?.binding !== "ASSETS")
  throw new Error("Check the Nitro Worker output before deploying.");
const policy = ts.transpileModule(await readFile("src/lib/media.server.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const entry = `import app from "./index.mjs";
import {shopArt} from "./media-policy.mjs";
export default {
 ...app,
 fetch(request, env, ctx){
  if (new URL(request.url).pathname.startsWith("/art/")) return shopArt(request,env);
  return app.fetch(request,env,ctx);
 }
};`;
await writeFile(".output/server/media-policy.mjs", policy);
await writeFile(".output/server/shop.mjs", entry);
config.main = "shop.mjs";
config.assets.run_worker_first = ["/art/*"];
await writeFile(configPath, JSON.stringify(config, null, 2) + "\n");
