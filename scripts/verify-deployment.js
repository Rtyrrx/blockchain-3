const hre = require("hardhat");

async function verify(address, args) {
  if (!address) {
    return;
  }

  try {
    await hre.run("verify:verify", {
      address,
      constructorArguments: args,
    });
  } catch (error) {
    console.error(`Verification failed for ${address}:`, error.message);
  }
}

async function main() {
  const deployer = (await hre.ethers.getSigners())[0];
  const mockTokenAddress = process.env.MOCK_TOKEN_ADDRESS;
  const vaultAddress = process.env.VAULT_ADDRESS;
  const gameItemsAddress = process.env.GAME_ITEMS_ADDRESS;

  console.log(`Verifying with ${deployer.address} on ${hre.network.name}`);

  await verify(mockTokenAddress, ["Assignment Token", "ATK", deployer.address]);
  await verify(vaultAddress, [mockTokenAddress, deployer.address]);
  await verify(gameItemsAddress, ["https://example.com/metadata/{id}.json", deployer.address]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
