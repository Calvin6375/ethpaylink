const hre = require("hardhat");

async function main() {
  console.log("Deploying PaymentGateway contract...");

  // Get the contract factory
  const PaymentGateway = await hre.ethers.getContractFactory("PaymentGateway");
  
  // Deploy the contract
  const paymentGateway = await PaymentGateway.deploy();

  // Wait for deployment to be mined
  await paymentGateway.waitForDeployment();

  const contractAddress = await paymentGateway.getAddress();
  console.log("PaymentGateway deployed to:", contractAddress);
  
  console.log("\n✅ Deployment successful!");
  console.log("📝 Update your .env file with:");
  console.log(`   CONTRACT_ADDRESS=${contractAddress}`);
  
  return contractAddress;
}

// Execute deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

