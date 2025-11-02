const { Web3 } = require("web3");
const { readFileSync, writeFileSync, existsSync } = require("fs");
const { join } = require("path");
require("dotenv").config();

// Contract ABI (minimal version for event listening)
const CONTRACT_ABI = [
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: "payer", type: "address" },
      { indexed: false, name: "amount", type: "uint256" },
      { indexed: true, name: "paymentId", type: "string" },
      { indexed: false, name: "timestamp", type: "uint256" },
    ],
    name: "PaymentReceived",
    type: "event",
  },
];

const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const DATA_FILE = join(__dirname, "../data/payments.json");

class EventListener {
  constructor() {
    this.web3 = new Web3(RPC_URL);
    this.contract = null;
    this.subscription = null;
    this.isListening = false;
  }

  // Initialize the listener
  async init() {
    if (!CONTRACT_ADDRESS) {
      console.log("⚠️  CONTRACT_ADDRESS not set in .env - event listener disabled");
      return false;
    }

    try {
      // Verify connection
      const isListening = await this.web3.eth.net.isListening();
      if (!isListening) {
        console.error("❌ Cannot connect to RPC:", RPC_URL);
        return false;
      }

      console.log("✅ Connected to blockchain:", RPC_URL);

      // Create contract instance
      this.contract = new this.web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);

      // Initialize data file
      this.initDataFile();

      return true;
    } catch (error) {
      console.error("❌ Failed to initialize event listener:", error.message);
      return false;
    }
  }

  // Initialize or read data file
  initDataFile() {
    const dir = join(__dirname, "../data");
    if (!existsSync(dir)) {
      const fs = require("fs");
      fs.mkdirSync(dir, { recursive: true });
    }

    if (!existsSync(DATA_FILE)) {
      writeFileSync(DATA_FILE, JSON.stringify({ payments: [] }, null, 2));
      console.log("📁 Created payments data file");
    }
  }

  // Start listening for events
  async start() {
    if (this.isListening) {
      console.log("⚠️  Event listener already running");
      return;
    }

    const initialized = await this.init();
    if (!initialized) {
      return;
    }

    try {
      console.log("👂 Listening for PaymentReceived events...");

      // Subscribe to events
      this.subscription = this.contract.events.PaymentReceived({
        fromBlock: "latest",
      });

      // Event handler
      this.subscription.on("data", async (event) => {
        await this.handleEvent(event);
      });

      this.subscription.on("error", (error) => {
        console.error("❌ Event subscription error:", error.message);
      });

      this.isListening = true;
      console.log("✅ Event listener started successfully");
    } catch (error) {
      console.error("❌ Failed to start event listener:", error.message);
    }
  }

  // Handle incoming event
  async handleEvent(event) {
    try {
      const { payer, amount, paymentId, timestamp } = event.returnValues;

      console.log("\n🎉 Payment received event detected!");
      console.log("   Payment ID:", paymentId);
      console.log("   Payer:", payer);
      console.log("   Amount:", this.web3.utils.fromWei(amount, "ether"), "ETH");
      console.log("   Block:", event.blockNumber);
      console.log("   TX:", event.transactionHash);

      // Store in JSON file
      this.savePayment({
        paymentId,
        payer,
        amount: this.web3.utils.fromWei(amount, "ether"),
        amountWei: amount,
        timestamp: Number(timestamp),
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
        receivedAt: new Date().toISOString(),
      });

      console.log("✅ Payment recorded in database");
    } catch (error) {
      console.error("❌ Error handling event:", error.message);
    }
  }

  // Save payment to JSON file
  savePayment(payment) {
    try {
      const data = JSON.parse(readFileSync(DATA_FILE, "utf8"));
      data.payments.push(payment);
      writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error("❌ Error saving payment:", error.message);
    }
  }

  // Stop listening
  stop() {
    if (this.subscription) {
      this.subscription.unsubscribe();
      console.log("🛑 Event listener stopped");
    }
    this.isListening = false;
  }

  // Get all payments
  getAllPayments() {
    try {
      const data = JSON.parse(readFileSync(DATA_FILE, "utf8"));
      return data.payments || [];
    } catch (error) {
      console.error("❌ Error reading payments:", error.message);
      return [];
    }
  }

  // Get payment by ID
  getPaymentById(paymentId) {
    try {
      const data = JSON.parse(readFileSync(DATA_FILE, "utf8"));
      return data.payments.find((p) => p.paymentId === paymentId) || null;
    } catch (error) {
      console.error("❌ Error reading payment:", error.message);
      return null;
    }
  }
}

// Singleton instance
const eventListener = new EventListener();

module.exports = eventListener;

