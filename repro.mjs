// Run: npm install && node repro.mjs
import fs from "node:fs";
import { rspack } from "@rspack/core";
import { RspackDevServer } from "@rspack/dev-server";
import WebSocket from "ws";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("repro-src", { recursive: true });
fs.writeFileSync("repro-src/index.js", "console.log(1);");

const compiler = rspack({
  mode: "development",
  context: process.cwd(),
  entry: "./repro-src/index.js",
  output: { path: process.cwd() + "/repro-dist" },
  devtool: false,
});

let builds = 0;
let firstHash;
compiler.hooks.done.tap("record", (stats) => {
  builds++;
  if (builds === 1) firstHash = stats.hash;
});
// Keep the 2nd build running for a while, like a slow build would.
compiler.hooks.emit.tapPromise("slow", async () => {
  if (builds >= 1) await sleep(1500);
});

const server = new RspackDevServer({ port: 8765, host: "127.0.0.1", hot: "only", client: false }, compiler);
await server.start();
while (builds < 1) await sleep(50);
console.log("hash of the last finished build:", firstHash);

fs.writeFileSync("repro-src/index.js", "console.log(2);"); // starts build 2
await sleep(600); // build 2 is running

// A page connects while build 2 is running.
const ws = new WebSocket("ws://127.0.0.1:8765/ws", { headers: { origin: "http://127.0.0.1:8765" } });
const hashes = [];
ws.on("message", (m) => {
  const msg = JSON.parse(m);
  if (msg.type === "hash") hashes.push({ hash: msg.data, buildsDone: builds });
});
await sleep(3500);
console.log("hash messages the page received (and how many builds had finished):", hashes);
ws.close();
await server.stop();
process.exit(0);
