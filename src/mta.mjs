import dgram from "node:dgram";

const QUERY_PACKET = Buffer.from("s");
const RESPONSE_HEADER = Buffer.from("EYE1");
const GAME_TAG = "mta";
const QUERY_TIMEOUT_MS = 7500;

function readByteString(packet, offset) {
  if (offset >= packet.length) {
    throw new Error("MTA yanıtı beklenmedik şekilde sona erdi");
  }

  const length = packet.readUInt8(offset);
  const end = offset + length;
  if (length === 0 || end > packet.length) {
    throw new Error("MTA yanıtında geçersiz metin");
  }

  return {
    value: packet.subarray(offset + 1, end).toString("utf8"),
    nextOffset: end,
  };
}

function parsePlayerCount(packet) {
  if (packet.length < 5 || !packet.subarray(0, 4).equals(RESPONSE_HEADER)) {
    throw new Error("MTA geçersiz yanıt gönderdi");
  }

  let offset = 4;
  const game = readByteString(packet, offset);
  offset = game.nextOffset;

  if (game.value !== GAME_TAG) {
    throw new Error("Yanıt bir MTA sunucusundan gelmedi");
  }

  const info = [];
  for (let index = 0; index < 8; index += 1) {
    const item = readByteString(packet, offset);
    info.push(item.value);
    offset = item.nextOffset;
  }

  const players = Number.parseInt(info[6] ?? "0", 10);
  const maxPlayers = Number.parseInt(info[7] ?? "0", 10);
  if (!Number.isFinite(players) || !Number.isFinite(maxPlayers)) {
    throw new Error("MTA oyuncu sayısı geçersiz");
  }

  return {
    players: Math.max(0, players),
    maxPlayers: Math.max(0, maxPlayers),
  };
}

function queryMtaServer(host, port) {
  return new Promise((resolve, reject) => {
    const socket = dgram.createSocket("udp4");
    let settled = false;

    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      socket.removeAllListeners();
      try {
        socket.close();
      } catch {
        // Soket hata sırasında zaten kapanmış olabilir.
      }

      if (error) reject(error);
      else resolve(result);
    };

    const timeout = setTimeout(() => {
      finish(new Error("MTA sunucusundan yanıt alınamadı"));
    }, QUERY_TIMEOUT_MS);

    socket.once("error", (error) => finish(error));
    socket.once("message", (message) => {
      try {
        finish(undefined, parsePlayerCount(message));
      } catch (error) {
        finish(error instanceof Error ? error : new Error("Geçersiz MTA yanıtı"));
      }
    });

    socket.connect(port + 123, host, () => {
      socket.send(QUERY_PACKET, (error) => {
        if (error) finish(error);
      });
    });
  });
}

export async function getMtaStatus() {
  const host = process.env.MTA_SERVER_HOST?.trim();
  const port = Number(process.env.MTA_SERVER_PORT?.trim());

  if (!host || !Number.isInteger(port) || port < 1 || port > 65412) {
    return {
      online: false,
      players: 0,
      maxPlayers: 0,
      error: "MTA_SERVER_HOST veya MTA_SERVER_PORT eksik ya da hatalı",
    };
  }

  try {
    return {
      online: true,
      ...(await queryMtaServer(host, port)),
    };
  } catch (error) {
    return {
      online: false,
      players: 0,
      maxPlayers: 0,
      error: error instanceof Error ? error.message : "MTA sorgusu başarısız",
    };
  }
}