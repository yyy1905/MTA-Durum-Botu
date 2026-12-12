import "dotenv/config";
import { startDiscordBot } from "./discord-bot.mjs";

console.log("MTA Discord durum botu başlatılıyor");
const stop = startDiscordBot();

const shutdown = () => {
  stop();
  process.exit(0);
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);