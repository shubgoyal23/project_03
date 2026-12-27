import { mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import next from "next";
import { api } from "./api/router";
import { connect } from "./api/db";
const port = Number(process.env.PORT || 3000);
const httpServer = createServer();
const web = next({
  httpServer,
  hostname: "127.0.0.1",
  dev: !process.argv.includes("--production"),
  port,
});
await web.prepare();
const dataDir = process.env.DATA_DIR || "./other/.data";
if (!process.env.DATA_DIR) await mkdir("./other", { recursive: true });
const { db } = await connect(dataDir, true);
const server = api(db);
const handle = web.getRequestHandler();
server.use((req, res) => handle(req, res));
httpServer.on("request", server);
httpServer.listen(port, "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + port),
);
