import { createServer } from "node:http";

import { env } from "./env.js";
import { app } from "./app.js";

const server = createServer(app);

server.on("error", (err: NodeJS.ErrnoException) => {
  console.error("Server failed to start:", err.message);
  process.exit(1);
});

server.listen(env.port, () => {
  console.log(`Listening on http://localhost:${env.port} (${env.nodeEnv})`);
});
