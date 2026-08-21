const express = require("express");
const multer = require("multer");
const FormData = require("form-data");
const axios = require("axios");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024
    }
});

app.get("/", (req, res) => {
    res.send("Aqsa Print Service Backend is running ✅");
});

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

        const message =
`🖨️ NEW PRINT ORDER

👤 Name: ${name}
📱 Mobile: ${phone}

📝 Instructions:
${instructions}

📄 File: ${req.file.originalname}`;

        // Notification message
        await axios.post(
            `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
            {
                chat_id: process.env.CHAT_ID,
                text: message
            }
        );

        // File send
        const form = new FormData();

        form.append("chat_id", process.env.CHAT_ID);
        form.append(
            "document",
            req.file.buffer,
            {
                filename: req.file.originalname,
                contentType: req.file.mimetype
            }
        );

        await axios.post(
            `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendDocument`,
            form,
            {
                headers: form.getHeaders()
            }
        );

        res.json({
            success: true,
            message: "File successfully sent to Telegram ✅"
        });

    } catch (error) {
        console.error(error.response?.data || error.message);

        res.status(500).json({
            success: false,
            message: "File send nahi ho payi."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
