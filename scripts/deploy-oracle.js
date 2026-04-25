const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const priceFeed = process.env.BASE_SEPOLIA_ETH_USD_FEED;
  const threshold = process.env.PRICE_THRESHOLD_USD || "3000000000000000000000";

  if (!priceFeed) {
    throw new Error("Missing BASE_SEPOLIA_ETH_USD_FEED in .env");
  }

  console.log(`Deploying PriceDependentVault with ${deployer.address} on ${hre.network.name}`);

  const PriceDependentVault = await hre.ethers.getContractFactory("PriceDependentVault");
  const vault = await PriceDependentVault.deploy(priceFeed, 60 * 60, threshold);
  await vault.waitForDeployment();

  console.log("PriceDependentVault:", await vault.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
