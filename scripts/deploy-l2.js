const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();

  console.log(`Deploying with ${deployer.address} on ${hre.network.name}`);

  const MockERC20 = await hre.ethers.getContractFactory("MockERC20");
  const mockToken = await MockERC20.deploy("Assignment Token", "ATK", deployer.address);
  await mockToken.waitForDeployment();

  const Vault = await hre.ethers.getContractFactory("Vault");
  const vault = await Vault.deploy(await mockToken.getAddress(), deployer.address);
  await vault.waitForDeployment();

  const GameItems = await hre.ethers.getContractFactory("GameItems");
  const gameItems = await GameItems.deploy(
    "https://example.com/metadata/{id}.json",
    deployer.address
  );
  await gameItems.waitForDeployment();

  console.log("MockERC20:", await mockToken.getAddress());
  console.log("Vault:", await vault.getAddress());
  console.log("GameItems:", await gameItems.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
