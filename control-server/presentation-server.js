import express from "express"; 
import cors from "cors"; 
import bodyParser from "body-parser"; 

const app = express(); 
app.use(cors()); 
app.use(bodyParser.json()); 

const PORT = 3000; 

// Mock data for presentation
const mockDevice = {
  deviceId: "presentation-device-123",
  deviceName: "raspberrypi",
  ipAddress: "10.0.0.2",
  vpnConnected: false,
  registeredAt: new Date().toISOString()
};

app.post("/login", (req, res) => { 
  res.json({ success: true, message: "Login successful (Presentation Mode)" }); 
}); 

app.get("/devices", (req, res) => { 
  res.json([mockDevice]); 
}); 

app.post("/register-device", (req, res) => { 
  res.json({ success: true, device: mockDevice }); 
}); 

app.get("/device-config/:deviceId", (req, res) => { 
  res.json({ 
    success: true, 
    config: { 
      privateKey: "MOCK_PRIVATE_KEY", 
      publicKey: "MOCK_PUBLIC_KEY", 
      serverPublicKey: "eOf5NQcdF8eJUBrr3hyt/5saKHR/VMjoyYSf2QMw6nE=", 
      ipAddress: "10.0.0.2", 
      serverIP: "127.0.0.1", 
      endpoint: "127.0.0.1:51820", 
    }, 
  }); 
}); 

app.post("/use-internet", (req, res) => { 
  mockDevice.vpnConnected = true;
  res.json({ success: true, message: "VPN Started (Demo)" }); 
}); 

app.post("/stop-internet", (req, res) => { 
  mockDevice.vpnConnected = false;
  res.json({ success: true, message: "VPN Stopped (Demo)" }); 
}); 

app.get("/vpn-status", (req, res) => { 
  res.json({ status: mockDevice.vpnConnected ? "connected" : "disconnected" }); 
}); 

app.listen(PORT, '0.0.0.0', () => { 
  console.log(`🚀 PRESENTATION MOCK SERVER RUNNING ON PORT ${PORT}`); 
  console.log(`Use your laptop's IP address in the app.`);
}); 
