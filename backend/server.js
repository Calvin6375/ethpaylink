require("dotenv").config();
const express = require("express");
const cors = require("cors");
const paymentRoutes = require("./routes/payments");
const eventListener = require("./services/eventListener");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api", paymentRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "EthPayLink API is running" });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    name: "EthPayLink API",
    version: "1.0.0",
    endpoints: {
      health: "/health",
      createLink: "POST /api/create-link",
      getTransactions: "GET /api/transactions",
      getTransaction: "GET /api/transactions/:id",
    },
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 EthPayLink API server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

// Start event listener
eventListener.start();

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n⚠️  Shutting down gracefully...");
  eventListener.stop();
  process.exit(0);
});

module.exports = app;

