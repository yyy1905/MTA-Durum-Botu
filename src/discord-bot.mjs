import { getMtaStatus } from "./mta.mjs";

const GATEWAY_URL = "wss://gateway.discord.gg/?v=10&encoding=json";
const UPDATE_INTERVAL_MS = 60_000;

function activityName(status) {
  return status.online
    ? `MTA açık | ${status.players} oyuncu / discord.gg/westlinemta`
    : "MTA kapalı";
}

function identify(token) {
  return {
    op: 2,
    d: {
      token,
      intents: 0,
      properties: {
        os: process.platform,
        browser: "mta-status-bot",
        device: "mta-status-bot",
      },
    },
  };
}

function presence(status) {
  return {
    op: 3,
    d: {
      since: null,
      activities: [
        {
          name: activityName(status),
          type: 3,
        },
      ],
      status: "online",
      afk: false,
    },
  };
}

export function startDiscordBot() {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!token) {
    throw new Error("DISCORD_BOT_TOKEN bulunamadı. .env dosyasını doldurun.");
  }

  let socket;
  let sequence = null;
  let heartbeat;
  let reconnectTimer;
  let pollTimer;
  let stopped = false;
  let lastActivity = "";
  let reconnectDelay = 5000;

  const send = (payload) => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    }
  };

  const updatePresence = async () => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;

    const status = await getMtaStatus();
    const nextActivity = activityName(status);
    if (nextActivity === lastActivity) return;

    lastActivity = nextActivity;
    send(presence(status));

    if (status.online) {
      console.log(`MTA açık: ${status.players}/${status.maxPlayers} oyuncu`);
    } else {
      console.log(`MTA kapalı: ${status.error}`);
    }
  };

  const stopHeartbeat = () => {
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = undefined;
    }
  };

  const scheduleReconnect = () => {
    if (stopped || reconnectTimer) return;
    const delay = reconnectDelay;
    reconnectDelay = Math.min(reconnectDelay * 2, 60_000);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined;
      connect();
    }, delay);
  };

  const connect = () => {
    if (stopped) return;

    socket = new WebSocket(GATEWAY_URL);
    socket.addEventListener("open", () => {
      console.log("Discord bağlantısı açıldı");
    });

    socket.addEventListener("message", (event) => {
      const payload = JSON.parse(String(event.data));
      if (payload.s !== undefined && payload.s !== null) {
        sequence = payload.s;
      }

      if (payload.op === 10) {
        const interval = payload.d.heartbeat_interval;
        send({ op: 1, d: sequence });
        heartbeat = setInterval(() => send({ op: 1, d: sequence }), interval);
        send(identify(token));
      } else if (payload.op === 11) {
        return;
      } else if (payload.op === 1) {
        send({ op: 1, d: sequence });
      } else if (payload.op === 7 || payload.op === 9) {
        socket.close();
      } else if (payload.op === 0 && payload.t === "READY") {
        reconnectDelay = 5000;
        console.log("Discord botu çevrimiçi");
        if (!pollTimer) {
          void updatePresence();
          pollTimer = setInterval(() => void updatePresence(), UPDATE_INTERVAL_MS);
        }
      }
    });

    socket.addEventListener("error", () => {
      console.error("Discord bağlantı hatası");
    });

    socket.addEventListener("close", () => {
      stopHeartbeat();
      if (!stopped) {
        console.log("Discord bağlantısı kapandı, yeniden bağlanılacak");
        scheduleReconnect();
      }
    });
  };

  connect();

  return () => {
    stopped = true;
    stopHeartbeat();
    if (pollTimer) clearInterval(pollTimer);
    if (reconnectTimer) clearTimeout(reconnectTimer);
    socket?.close();
  };
}