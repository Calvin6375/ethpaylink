# 🌐 EthPayLink – Ethereum Payment Gateway

A decentralized payment system bridging smart contracts and APIs for real-time ETH and ERC-20 transactions — inspired by Kotani Pay's blockchain payment rails.

---

## 🎯 Overview

EthPayLink is a full-stack payment gateway that allows users to:
- **Create payment links** with unique identifiers and amounts
- **Pay in ETH** directly from MetaMask or any Web3 wallet
- **Trigger backend events** automatically on successful payments
- **Track transactions** via REST API and blockchain events

---

## 🏗️ Architecture

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   Frontend      │──────▶│   Express API   │──────▶│  MongoDB/JSON   │
│  (Web3 Wallet)  │       │   (Backend)     │       │   (Database)    │
└─────────────────┘       └─────────────────┘       └─────────────────┘
         │                        │                           ▲
         │                        │                           │
         └────────────────────────┴───────────────────────────┘
                                  │
                                  │ Web3.js Event Listener
                                  ▼
                       ┌─────────────────────┐
                       │  Solidity Contract  │
                       │  (PaymentGateway)   │
                       │  on Blockchain      │
                       └─────────────────────┘
```

---

## 🚀 Features

### Smart Contract (`PaymentGateway.sol`)
- ✅ Create payment links with unique IDs
- ✅ Accept ETH payments with automatic validation
- ✅ Emit `PaymentReceived` events for all payments
- ✅ Refund excess payments automatically
- ✅ Owner withdrawal functionality
- ✅ View-only functions for payment status

### Backend API
- ✅ RESTful endpoints for payment management
- ✅ Real-time blockchain event listening
- ✅ Automatic transaction recording
- ✅ JSON file storage (MongoDB optional)
- ✅ Contract integration via Web3.js

### Testing
- ✅ Comprehensive Hardhat test suite
- ✅ Integration tests for event emission
- ✅ Payment flow verification

---

## 📁 Project Structure

```
ethpaylink/
├── contracts/
│   └── PaymentGateway.sol      # Main smart contract
├── scripts/
│   └── deploy.js                # Deployment script
├── test/
│   └── PaymentGateway.test.js   # Hardhat tests
├── backend/
│   ├── server.js                # Express server
│   ├── routes/
│   │   └── payments.js          # API routes
│   ├── services/
│   │   └── eventListener.js     # Blockchain event listener
│   └── data/
│       └── payments.json        # Transaction storage
├── hardhat.config.js            # Hardhat configuration
├── package.json                 # Dependencies
├── .env.example                 # Environment template
├── .gitignore                   # Git ignore rules
└── README.md                    # This file
```

---

## 🛠️ Tech Stack

- **Smart Contracts:** Solidity ^0.8.24
- **Development:** Hardhat
- **Backend:** Node.js + Express
- **Blockchain:** Web3.js ^4.3.0
- **Storage:** JSON file (MongoDB optional)
- **Testing:** Chai + Hardhat

---

## 📦 Installation

### Prerequisites

- Node.js v16+ 
- npm or yarn
- MetaMask or Web3 wallet (for frontend)

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ethpaylink
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Copy environment file**
   ```bash
   cp .env.example .env
   ```

4. **Configure `.env` file**
   ```env
   RPC_URL=http://127.0.0.1:8545
   PRIVATE_KEY=your_private_key_here
   CHAIN_ID=1337
   CONTRACT_ADDRESS=
   PORT=3000
   ```

---

## 🚀 Deployment & Usage

### 1. Start Local Blockchain

Terminal 1: Start Hardhat local network
```bash
npm run node
```

This will start a local Ethereum node at `http://127.0.0.1:8545` with 20 test accounts pre-funded with 10000 ETH each.

### 2. Deploy Smart Contract

Terminal 2: Deploy the contract
```bash
npm run deploy
```

**Copy the contract address** from the output and update your `.env` file:
```env
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### 3. Start Backend Server

Terminal 3: Start the Express API
```bash
npm run backend
```

The server will start on `http://localhost:3000` and begin listening for blockchain events.

### 4. Run Tests (Optional)

Test the smart contract:
```bash
npm test
```

---

## 🔌 API Endpoints

### Base URL: `http://localhost:3000`

### Health Check
```bash
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "message": "EthPayLink API is running"
}
```

### Create Payment Link
```bash
POST /api/create-link
Content-Type: application/json

{
  "paymentId": "invoice-12345",
  "amount": "0.5"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment link created successfully",
  "data": {
    "paymentId": "invoice-12345",
    "amount": "0.5",
    "amountWei": "500000000000000000",
    "transactionHash": "0x..."
  }
}
```

### Get All Transactions
```bash
GET /api/transactions
```

**Response:**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "paymentId": "invoice-12345",
      "payer": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
      "amount": "0.5",
      "timestamp": 1699000000,
      "transactionHash": "0x...",
      "receivedAt": "2024-01-01T12:00:00.000Z"
    }
  ]
}
```

### Get Specific Transaction
```bash
GET /api/transactions/:id
```

**Example:**
```bash
GET /api/transactions/invoice-12345
```

### Get Contract Info
```bash
GET /api/contract-info
```

---

## 🧪 Testing with cURL

### 1. Create a Payment Link
```bash
curl -X POST http://localhost:3000/api/create-link \
  -H "Content-Type: application/json" \
  -d '{
    "paymentId": "test-payment-001",
    "amount": "0.1"
  }'
```

### 2. View Contract Info
```bash
curl http://localhost:3000/api/contract-info
```

### 3. Get All Transactions
```bash
curl http://localhost:3000/api/transactions
```

---

## 🔗 Making Payments

### Option 1: Using MetaMask

1. **Connect MetaMask** to `http://localhost:8545` (Hardhat local network)
   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 1337
   - Currency: ETH

2. **Import test account** (optional):
   - One of the 20 pre-funded accounts from Hardhat
   - Private keys are printed in the console when starting `npm run node`

3. **Send ETH** to the contract address using MetaMask:
   - `To:` Your contract address
   - `Amount:` The required amount (e.g., 0.1 ETH)
   - Include payment ID in the data field (optional)

### Option 2: Using Web3.js Script

Create `scripts/testPayment.js`:
```javascript
const { Web3 } = require("web3");
require("dotenv").config();

const web3 = new Web3(process.env.RPC_URL);
const CONTRACT_ABI = [/* paste from artifacts */];
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

async function makePayment() {
  const contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);
  const accounts = await web3.eth.getAccounts();
  
  await contract.methods.pay("test-payment-001").send({
    from: accounts[1],
    value: web3.utils.toWei("0.1", "ether"),
    gas: 100000
  });
  
  console.log("✅ Payment successful!");
}

makePayment();
```

---

## 📊 Event Monitoring

The backend automatically listens for `PaymentReceived` events:

```
👂 Listening for PaymentReceived events...
🎉 Payment received event detected!
   Payment ID: test-payment-001
   Payer: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
   Amount: 0.1 ETH
   Block: 5
   TX: 0x...
✅ Payment recorded in database
```

---

## 🐛 Troubleshooting

### Issue: "CONTRACT_ADDRESS not set"
**Solution:** Deploy the contract first using `npm run deploy` and update `.env`.

### Issue: "Cannot connect to RPC"
**Solution:** Ensure Hardhat local node is running: `npm run node`

### Issue: "No accounts available"
**Solution:** Check that `PRIVATE_KEY` is set in `.env` or Hardhat node is running.

### Issue: Event listener not detecting payments
**Solution:** 
1. Check contract address is correct in `.env`
2. Verify backend is running and started after deployment
3. Check console logs for errors

---

## 🔒 Security Notes

- **⚠️ Never commit `.env` file** with real private keys
- **⚠️ Use test networks** for development
- **⚠️ Deploy contracts** only with trusted RPC providers
- **⚠️ Validate inputs** on both frontend and backend
- **⚠️ Implement rate limiting** in production

---

## 🌐 Production Deployment

### Smart Contract to Sepolia Testnet

1. Get Sepolia ETH from [Faucet](https://sepoliafaucet.com)
2. Update `.env`:
   ```env
   RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
   CHAIN_ID=11155111
   ```
3. Deploy: `npx hardhat run scripts/deploy.js --network sepolia`

### Backend Deployment

Deploy to any Node.js hosting:
- Heroku
- Railway
- Vercel (Serverless)
- DigitalOcean
- AWS EC2

Update environment variables in your hosting platform.

---

## 🧑‍💻 Development

### Compile Contracts
```bash
npm run compile
```

### Run Tests
```bash
npm test
```

### Run All Services
```bash
npm run dev
# Runs both Hardhat node and backend in parallel
```

---

## 📝 License

MIT License - Feel free to use this project for learning and production purposes.

---

## 🙏 Acknowledgments

- Inspired by [Kotani Pay](https://kotanipay.com)
- Built with [Hardhat](https://hardhat.org)
- Powered by Ethereum

---

## 📧 Support

For issues and questions, please open a GitHub issue or contact the maintainers.

---

**Happy Building! 🚀**

