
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

// Website files serve karega
app.use(express.static(__dirname));

// File upload settings
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});

// Website
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "Index.html"));
});

// Print order upload
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "File nahi mili."
      });
    }

    const name = req.body.customer_name || "Not provided";
    const phone = req.body.customer_phone || "Not provided";
    const instructions = req.body.instructions || "No instructions";

    const message = `🖨️ NEW PRINT ORDER

👤 Name: ${name}
📱 Mobile: ${phone}

📝 Instructions:
${instructions}

📄 File: ${req.file.originalname}`;

    // Telegram notification
    await axios.post(
      `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
      {
        chat_id: process.env.CHAT_ID,
        text: message
      }
    );

    // Telegram par file bhejna
    const form = new FormData();

    form.append("chat_id", process.env.CHAT_ID);

    form.append("document", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    await axios.post(
      `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendDocument`,
      form,
      {
        headers: form.getHeaders()
      }
    );

    res.json({
      success: true,
      message: "Order successfully Telegram par bhej diya gaya ✅"
    });

  } catch (error) {
    console.error(
      error.response?.data || error.message
    );

    res.status(500).json({
      success: false,
      message: "Order send nahi ho paya."
    });
  }
});

// Railway ka PORT automatically use hoga
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Aqsa Print Service running on port ${PORT}`);
});
