import http from "node:http";
import { app } from "./app";
import { prisma } from "./db";
import { env } from "./env";
import { initWebsocket } from "./websocket";

const server = http.createServer(app);
initWebsocket(server, app);

server.listen(env.port, env.host, () => {
  console.log(`Pet app API listening on http://${env.host}:${env.port}`);
});

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
