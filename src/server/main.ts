import { startServer } from "./server";

// PORT and DB_PATH come from the environment (the systemd unit on the VPS); the defaults suit local play.
const server = startServer({ port: Number(process.env.PORT ?? 3000), dbPath: process.env.DB_PATH ?? "novazemja.db" });
console.log(`Нова земја: ${server.url}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.stop();
    process.exit(0);
  });
}
