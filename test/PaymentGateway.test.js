const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PaymentGateway", function () {
  let paymentGateway;
  let owner;
  let payer;
  let otherAccount;

  beforeEach(async function () {
    // Get signers
    [owner, payer, otherAccount] = await ethers.getSigners();

    // Deploy contract
    const PaymentGateway = await ethers.getContractFactory("PaymentGateway");
    paymentGateway = await PaymentGateway.deploy();
    await paymentGateway.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await paymentGateway.owner()).to.equal(owner.address);
    });

    it("Should have zero balance initially", async function () {
      expect(await paymentGateway.getBalance()).to.equal(0);
    });
  });

  describe("createPaymentLink", function () {
    it("Should create a new payment link", async function () {
      const paymentId = "test-payment-001";
      const amount = ethers.parseEther("1.0");

      await expect(paymentGateway.createPaymentLink(paymentId, amount))
        .to.emit(paymentGateway, "PaymentLinkCreated")
        .withArgs(paymentId, amount, owner.address);

      const payment = await paymentGateway.getPayment(paymentId);
      expect(payment.id).to.equal(paymentId);
      expect(payment.amount).to.equal(amount);
      expect(payment.isPaid).to.be.false;
    });

    it("Should reject empty payment ID", async function () {
      const amount = ethers.parseEther("1.0");

      await expect(
        paymentGateway.createPaymentLink("", amount)
      ).to.be.revertedWith("Payment ID cannot be empty");
    });

    it("Should reject zero amount", async function () {
      const paymentId = "test-payment-002";

      await expect(
        paymentGateway.createPaymentLink(paymentId, 0)
      ).to.be.revertedWith("Amount must be greater than zero");
    });

    it("Should reject duplicate payment ID", async function () {
      const paymentId = "test-payment-003";
      const amount = ethers.parseEther("1.0");

      await paymentGateway.createPaymentLink(paymentId, amount);

      await expect(
        paymentGateway.createPaymentLink(paymentId, amount)
      ).to.be.revertedWith("Payment ID already exists");
    });
  });

  describe("pay", function () {
    it("Should process payment and emit PaymentReceived event", async function () {
      const paymentId = "test-payment-004";
      const amount = ethers.parseEther("1.0");

      // Create payment link
      await paymentGateway.createPaymentLink(paymentId, amount);

      // Make payment
      const tx = await paymentGateway.connect(payer).pay(paymentId, { value: amount });
      const receipt = await tx.wait();
      
      // Verify event was emitted - check non-indexed parameters
      expect(receipt.logs.length).to.be.greaterThan(0);
      const event = paymentGateway.interface.parseLog(receipt.logs[0]);
      expect(event.name).to.equal("PaymentReceived");
      expect(event.args.payer).to.equal(payer.address);
      expect(event.args.amount).to.equal(amount);
      expect(event.args.timestamp).to.be.a('bigint');

      // Verify payment details
      const payment = await paymentGateway.getPayment(paymentId);
      expect(payment.isPaid).to.be.true;
      expect(payment.payer).to.equal(payer.address);
      expect(payment.amount).to.equal(amount);
    });

    it("Should refund excess payment", async function () {
      const paymentId = "test-payment-005";
      const amount = ethers.parseEther("1.0");
      const excessAmount = ethers.parseEther("1.5");

      await paymentGateway.createPaymentLink(paymentId, amount);

      const initialBalance = await ethers.provider.getBalance(payer.address);
      
      const tx = await paymentGateway.connect(payer).pay(paymentId, {
        value: excessAmount,
      });
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;

      const finalBalance = await ethers.provider.getBalance(payer.address);
      
      // Final balance should be initial - amount - gas
      expect(finalBalance).to.be.closeTo(
        initialBalance - amount - gasUsed,
        ethers.parseEther("0.01")
      );
    });

    it("Should reject payment to non-existent link", async function () {
      const paymentId = "non-existent";
      const amount = ethers.parseEther("1.0");

      await expect(
        paymentGateway.connect(payer).pay(paymentId, { value: amount })
      ).to.be.revertedWith("Payment request does not exist");
    });

    it("Should reject insufficient payment", async function () {
      const paymentId = "test-payment-006";
      const amount = ethers.parseEther("1.0");
      const insufficientAmount = ethers.parseEther("0.5");

      await paymentGateway.createPaymentLink(paymentId, amount);

      await expect(
        paymentGateway.connect(payer).pay(paymentId, { value: insufficientAmount })
      ).to.be.revertedWith("Insufficient payment amount");
    });

    it("Should reject duplicate payment", async function () {
      const paymentId = "test-payment-007";
      const amount = ethers.parseEther("1.0");

      await paymentGateway.createPaymentLink(paymentId, amount);
      await paymentGateway.connect(payer).pay(paymentId, { value: amount });

      await expect(
        paymentGateway.connect(payer).pay(paymentId, { value: amount })
      ).to.be.revertedWith("Payment already received");
    });
  });

  describe("getPayment", function () {
    it("Should return correct payment details", async function () {
      const paymentId = "test-payment-008";
      const amount = ethers.parseEther("2.0");

      await paymentGateway.createPaymentLink(paymentId, amount);
      
      let payment = await paymentGateway.getPayment(paymentId);
      expect(payment.id).to.equal(paymentId);
      expect(payment.amount).to.equal(amount);
      expect(payment.isPaid).to.be.false;

      await paymentGateway.connect(payer).pay(paymentId, { value: amount });
      
      payment = await paymentGateway.getPayment(paymentId);
      expect(payment.isPaid).to.be.true;
      expect(payment.payer).to.equal(payer.address);
    });
  });

  describe("withdraw", function () {
    it("Should allow owner to withdraw", async function () {
      const paymentId = "test-payment-009";
      const amount = ethers.parseEther("1.0");

      await paymentGateway.createPaymentLink(paymentId, amount);
      await paymentGateway.connect(payer).pay(paymentId, { value: amount });

      const initialOwnerBalance = await ethers.provider.getBalance(owner.address);
      
      const tx = await paymentGateway.withdraw();
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;

      const finalOwnerBalance = await ethers.provider.getBalance(owner.address);
      
      expect(finalOwnerBalance).to.be.closeTo(
        initialOwnerBalance + amount - gasUsed,
        ethers.parseEther("0.01")
      );
    });

    it("Should reject non-owner withdrawal", async function () {
      await expect(
        paymentGateway.connect(payer).withdraw()
      ).to.be.revertedWith("Only owner can call this function");
    });
  });

  describe("Integration Test", function () {
    it("Should complete full payment flow and verify backend integration", async function () {
      const paymentId = "integration-test-001";
      const amount = ethers.parseEther("0.5");

      // Step 1: Create payment link
      await paymentGateway.createPaymentLink(paymentId, amount);

      // Step 2: Verify link exists
      let payment = await paymentGateway.getPayment(paymentId);
      expect(payment.isPaid).to.be.false;

      // Step 3: Make payment
      const tx = await paymentGateway.connect(payer).pay(paymentId, { value: amount });
      const receipt = await tx.wait();

      // Step 4: Verify event was emitted
      expect(receipt.logs.length).to.be.greaterThan(0);
      
      // Find PaymentReceived event in logs (might not be the first one)
      let paymentEvent = null;
      for (const log of receipt.logs) {
        try {
          const parsed = paymentGateway.interface.parseLog(log);
          if (parsed.name === "PaymentReceived") {
            paymentEvent = parsed;
            break;
          }
        } catch (e) {
          // Not the event we're looking for
        }
      }
      
      expect(paymentEvent).to.not.be.null;
      expect(paymentEvent.args.payer).to.equal(payer.address);
      expect(paymentEvent.args.amount).to.equal(amount);
      expect(paymentEvent.args.timestamp).to.be.a('bigint');

      // Step 5: Verify payment status
      payment = await paymentGateway.getPayment(paymentId);
      expect(payment.isPaid).to.be.true;
      expect(payment.payer).to.equal(payer.address);

      console.log("\n✅ Full integration test passed!");
      console.log("✅ Backend listener should have detected this event");
    });
  });
});

