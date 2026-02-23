const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// CORS
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

// Body parser
app.use(express.json());

// Logs erreurs globales
process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED REJECTION:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
});

// Connect DB (avec try/catch)
(async () => {
  try {
    const connectDB = require("./config/connectDB");
    await connectDB();
    console.log("✅ DB connected");
  } catch (e) {
    console.error("❌ DB connection failed:", e);
    process.exit(1);
  }
})();

// Routes (protégées)
try {
  app.use("/api/contact", require("./routes/contact"));
  console.log("✅ Routes loaded: /api/contact");
} catch (e) {
  console.error("❌ Routes load failed:", e);
  process.exit(1);
}

// Port
const port = process.env.PORT || 7800;

app.listen(port, () => console.log(`Server is running on port ${port}...`));