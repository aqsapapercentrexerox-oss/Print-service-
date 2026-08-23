const express = require("express");
const multer = require("multer");
const FormData = require("form-data");
const axios = require("axios");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Website files serve karne ke liye
app.use(express.static(__dirname));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});

// Home page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Aqsa Print Service is running ✅"
  });
});

// Print order upload
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    // File check
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "File nahi mili."
      });
    }

    // Customer details
    const name = req.body.customer_name || "Not provided";
    const phone = req.body.customer_phone || "Not provided";
    const instructions =
      req.body.instructions || "No instructions";

    // Telegram bot variables
    const BOT_TOKEN = process.env.BOT_TOKEN;
    const CHAT_ID = process.env.CHAT_ID;

    if (!BOT_TOKEN || !CHAT_ID) {
      console.error("BOT_TOKEN ya CHAT_ID missing hai.");

      return res.status(500).json({
        success: false,
        message: "Telegram configuration missing hai."
      });
    }

    // Order message
    const message = `🖨️ NEW PRINT ORDER

👤 Name: ${name}
📱 Mobile: ${phone}

📝 Instructions:
${instructions}

📄 File: ${req.file.originalname}`;

    // Telegram message bhejna
    await axios.post(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
      {
        chat_id: CHAT_ID,
        text: message
      }
    );

    // Telegram par file bhejna
    const form = new FormData();

    form.append("chat_id", CHAT_ID);

    form.append("document", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    await axios.post(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendDocument`,
      form,
      {
        headers: form.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      }
    );

    // Success response
    res.json({
      success: true,
      message: "Order successfully Telegram par bhej diya gaya ✅"
    });

  } catch (error) {
    console.error(
      "Telegram Error:",
      error.response?.data || error.message
    );

    res.status(500).json({
      success: false,
      message: "Order send nahi ho paya. Dobara try karein."
    });
  }
});

// Railway PORT
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Aqsa Print Service running on port ${PORT}`);
});

