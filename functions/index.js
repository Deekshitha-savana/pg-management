const functions = require("firebase-functions");
const Twilio = require("twilio");

exports.sendManualReminder = functions
  .region("us-central1")
  .https.onRequest(async (req, res) => {

    // CORS
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Access-Control-Allow-Headers", "Content-Type");
    res.set("Access-Control-Allow-Methods", "POST, OPTIONS");

    if (req.method === "OPTIONS") {
      return res.status(204).send("");
    }

    if (req.method !== "POST") {
      return res.status(403).json({
        error: "Use POST request only"
      });
    }

    const { phone, name } = req.body;

    if (!phone || !name) {
      return res.status(400).json({
        error: "phone and name are required"
      });
    }

    // ✅ CREATE TWILIO CLIENT **INSIDE** FUNCTION
    const client = new Twilio(
      process.env.TWILIO_SID,
      process.env.TWILIO_TOKEN
    );

    try {
      await client.messages.create({
        from: "whatsapp:+14155238886", // Twilio Sandbox
        to: `whatsapp:${phone}`,
        body: `Hello ${name}, this is a rent reminder from PG Manager.`
      });

      return res.json({
        success: true,
        message: "WhatsApp reminder sent successfully"
      });

    } catch (error) {
      console.error(error);
      return res.status(500).json({
        error: error.message
      });
    }
  });
