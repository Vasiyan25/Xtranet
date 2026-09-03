import express from "express"; 
import cors from "cors"; 
import bodyParser from "body-parser"; 
import { exec } from "child_process"; 
import os from "os"; 
import ngrok from "ngrok"; // 🔹 Added ngrok import
import "dotenv/config";

import { 
  getOrCreateDevice, 
  getDeviceConfig, 
  getAllDevices, 
  setDeviceVpnStatus 
} from "./device-registry.js"; 

const app = express(); 
app.use(cors()); 
app.use(bodyParser.json()); 

const PORT = 3000; 
const NGROK_AUTH_TOKEN = process.env.NGROK_AUTHTOKEN;
const NGROK_AUTOSTART = process.env.NGROK_AUTOSTART === "true";

// ----------------- Local IP ----------------- 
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

const localIP = getLocalIP(); 

// ----------------- Start Server & Ngrok ----------------- 
app.listen(PORT, '0.0.0.0', async () => { 
  console.log(`✅ Local server running on ${localIP}:${PORT}`); 

  if (!NGROK_AUTOSTART) {
    return;
  }
  
  try {
    if (!NGROK_AUTH_TOKEN) {
      throw new Error('NGROK_AUTHTOKEN is not set. Add it to control-server/.env.');
    }

    // Automatically start Ngrok tunnel
    const url = await ngrok.connect({
      proto: 'http',
      addr: PORT,
      authtoken: NGROK_AUTH_TOKEN
    });
    console.log(`🚀 NGROK PUBLIC URL: ${url}`);
    console.log(`🔹 Please copy this URL to your App.tsx and DeviceManager.ts`);
  } catch (err) {
    console.error('❌ Error starting Ngrok:', err.message);
  }
}); 

// ----------------- Users ----------------- 
const users = [ 
  { userId: "admin", password: "1234" }, 
  { userId: "user1", password: "pass1" }, 
]; 

// ... rest of your code ...