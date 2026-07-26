import axios from "axios";
import os from "os";

const SERVER_URL = "https://anciently-noisome-rosamaria.ngrok-free.dev";

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "127.0.0.1";
}

const deviceName = os.hostname();
const localIP = getLocalIP();

async function registerDevice() {
  try {
    await axios.get(`${SERVER_URL}/devices`);
    console.log(`✅ Device registered: ${deviceName}`);
  } catch (err) {
    console.log("❌ Error fetching devices:", err.message);
  }
}

async function loop() {
  while (true) {
    console.log(`[${new Date().toISOString()}] Laptop agent running. IP: ${localIP}`);
    await new Promise((resolve) => setTimeout(resolve, 10000));
  }
}

registerDevice();
loop();


