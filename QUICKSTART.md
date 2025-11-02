# 🚀 Quick Start Guide

Get EthPayLink running in 5 minutes!

## Prerequisites

✅ Node.js v16+ installed  
✅ Git installed

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env
```

Edit `.env` and add your configuration (defaults work for local development).

### 3. Start Local Blockchain

**Terminal 1:** Start Hardhat node
```bash
npm run node
```

Keep this running! You'll see 20 test accounts with 10,000 ETH each.

### 4. Deploy Smart Contract

**Terminal 2:** Deploy the contract
```bash
npm run deploy
```

**Copy the contract address** from the output and add it to your `.env` file:
```
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### 5. Start Backend API

**Terminal 3:** Start the Express server
```bash
npm run backend
```

The API is now running at `http://localhost:3000` 🎉

---

## Quick Test

### Test the API

Open a new terminal and run:

```bash
# 1. Create a payment link
curl -X POST http://localhost:3000/api/create-link \
  -H "Content-Type: application/json" \
  -d '{"paymentId": "test-001", "amount": "0.1"}'

# 2. Check transactions
curl http://localhost:3000/api/transactions

# 3. View contract info
curl http://localhost:3000/api/contract-info
```

### Run Contract Tests

```bash
npm test
```

All tests should pass! ✅

---

## Making Your First Payment

### Option A: Using Web3 Script

Create `scripts/testPayment.js`:

```javascript
const { Web3 } = require("web3");
require("dotenv").config();

const web3 = new Web3(process.env.RPC_URL);
const CONTRACT_ABI = require("../artifacts/contracts/PaymentGateway.sol/PaymentGateway.json").abi;
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

async function main() {
  const contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);
  const accounts = await web3.eth.getAccounts();
  
  console.log("Making payment...");
  await contract.methods.pay("test-001").send({
    from: accounts[1],  // Use account #2
    value: web3.utils.toWei("0.1", "ether"),
    gas: 100000
  });
  
  console.log("✅ Payment successful!");
  process.exit(0);
}

main();
```

Run it:
```bash
node scripts/testPayment.js
```

Watch Terminal 3 - you should see:
```
🎉 Payment received event detected!
   Payment ID: test-001
   Payer: 0x...
   Amount: 0.1 ETH
✅ Payment recorded in database
```

### Option B: Using MetaMask

1. **Connect to Local Network:**
   - Add Custom RPC: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   
2. **Import Test Account:**
   - Copy a private key from Terminal 1 (the Hardhat node output)
   - Import it into MetaMask

3. **Send Transaction:**
   - To: Contract Address
   - Amount: 0.1 ETH
   - Done!

---

## What's Happening?

1. ✅ Smart contract stores payment requests
2. ✅ Users pay ETH to the contract
3. ✅ Contract emits `PaymentReceived` events
4. ✅ Backend listens for events in real-time
5. ✅ Transactions saved to `backend/data/payments.json`

---

## Next Steps

- Read the full [README.md](README.md) for details
- Deploy to Sepolia testnet
- Build a frontend UI
- Add ERC-20 token support
- Integrate with MongoDB

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Cannot connect to RPC" | Make sure `npm run node` is running |
| "CONTRACT_ADDRESS not set" | Deploy contract and update `.env` |
| "No accounts available" | Check Hardhat node is running |
| Events not detected | Restart backend after deployment |

---

**Need help?** Check the [README.md](README.md) or open an issue.

Happy building! 🚀

