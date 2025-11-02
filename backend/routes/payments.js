const express = require("express");
const router = express.Router();
const { Web3 } = require("web3");
require("dotenv").config();

const web3 = new Web3(process.env.RPC_URL || "http://127.0.0.1:8545");
const eventListener = require("../services/eventListener");

// Contract ABI
const CONTRACT_ABI = [
  {
    inputs: [
      { name: "_id", type: "string" },
      { name: "_amount", type: "uint256" },
    ],
    name: "createPaymentLink",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "_id", type: "string" }],
    name: "pay",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ name: "_id", type: "string" }],
    name: "getPayment",
    outputs: [
      {
        components: [
          { name: "id", type: "string" },
          { name: "amount", type: "uint256" },
          { name: "payer", type: "address" },
          { name: "isPaid", type: "bool" },
          { name: "timestamp", type: "uint256" },
        ],
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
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

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

// Helper to get contract instance
function getContract() {
  if (!CONTRACT_ADDRESS) {
    throw new Error("CONTRACT_ADDRESS not set in environment");
  }
  return new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);
}

/**
 * POST /api/create-link
 * Create a new payment link
 */
router.post("/create-link", async (req, res) => {
  try {
    const { paymentId, amount } = req.body;

    if (!paymentId || !amount) {
      return res.status(400).json({
        error: "Missing required fields",
        required: ["paymentId", "amount"],
      });
    }

    if (!CONTRACT_ADDRESS) {
      return res.status(500).json({
        error: "Contract address not configured",
        message: "Set CONTRACT_ADDRESS in .env file",
      });
    }

    const contract = getContract();
    const accounts = await web3.eth.getAccounts();

    if (!accounts || accounts.length === 0) {
      return res.status(500).json({
        error: "No accounts available",
        message: "Ensure Hardhat node is running or private key is configured",
      });
    }

    // Convert amount to wei
    const amountWei = web3.utils.toWei(amount, "ether");

    // Create payment link
    const tx = await contract.methods.createPaymentLink(paymentId, amountWei).send({
      from: accounts[0],
      gas: 500000,
    });

    res.json({
      success: true,
      message: "Payment link created successfully",
      data: {
        paymentId,
        amount,
        amountWei: amountWei.toString(),
        transactionHash: tx.transactionHash,
      },
    });
  } catch (error) {
    console.error("Error creating payment link:", error);
    res.status(500).json({
      error: "Failed to create payment link",
      message: error.message,
    });
  }
});

/**
 * GET /api/transactions
 * Get all recorded transactions
 */
router.get("/transactions", async (req, res) => {
  try {
    const payments = eventListener.getAllPayments();

    res.json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    res.status(500).json({
      error: "Failed to fetch transactions",
      message: error.message,
    });
  }
});

/**
 * GET /api/transactions/:id
 * Get a specific transaction by payment ID
 */
router.get("/transactions/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Try to get from event listener storage
    let payment = eventListener.getPaymentById(id);

    // If not found, query the blockchain directly
    if (!payment && CONTRACT_ADDRESS) {
      try {
        const contract = getContract();
        const blockchainData = await contract.methods.getPayment(id).call();

        if (blockchainData && blockchainData.id) {
          payment = {
            paymentId: blockchainData.id,
            payer: blockchainData.payer,
            amount: web3.utils.fromWei(blockchainData.amount, "ether"),
            amountWei: blockchainData.amount,
            isPaid: blockchainData.isPaid,
            timestamp: Number(blockchainData.timestamp),
            source: "blockchain",
          };
        }
      } catch (err) {
        // Contract might not exist or other error
      }
    }

    if (!payment) {
      return res.status(404).json({
        error: "Transaction not found",
        paymentId: id,
      });
    }

    res.json({
      success: true,
      data: payment,
    });
  } catch (error) {
    console.error("Error fetching transaction:", error);
    res.status(500).json({
      error: "Failed to fetch transaction",
      message: error.message,
    });
  }
});

/**
 * GET /api/contract-info
 * Get contract address and status
 */
router.get("/contract-info", async (req, res) => {
  try {
    if (!CONTRACT_ADDRESS) {
      return res.status(404).json({
        error: "Contract not deployed",
        message: "Deploy contract first and update CONTRACT_ADDRESS in .env",
      });
    }

    const contract = getContract();
    let owner = null;
    let balance = null;

    try {
      owner = await contract.methods.owner().call();
      balance = await contract.methods.getBalance().call();
    } catch (err) {
      // Contract might have different ABI or error
    }

    res.json({
      success: true,
      data: {
        address: CONTRACT_ADDRESS,
        network: process.env.RPC_URL || "localhost",
        owner,
        balance: balance ? web3.utils.fromWei(balance, "ether") : null,
      },
    });
  } catch (error) {
    console.error("Error fetching contract info:", error);
    res.status(500).json({
      error: "Failed to fetch contract info",
      message: error.message,
    });
  }
});

module.exports = router;

