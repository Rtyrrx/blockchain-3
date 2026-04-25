const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Price feed integration", function () {
  async function deployFixture() {
    const [owner, alice, bob] = await ethers.getSigners();

    const MockAggregator = await ethers.getContractFactory("MockAggregator");
    const priceFeed = await MockAggregator.deploy(8, BigInt(3500e8));
    await priceFeed.waitForDeployment();

    const PriceFeedConsumer = await ethers.getContractFactory("PriceFeedConsumer");
    const consumer = await PriceFeedConsumer.deploy(await priceFeed.getAddress(), 3600);
    await consumer.waitForDeployment();

    const threshold = ethers.parseEther("3000");
    const PriceDependentVault = await ethers.getContractFactory("PriceDependentVault");
    const vault = await PriceDependentVault.deploy(await priceFeed.getAddress(), 3600, threshold);
    await vault.waitForDeployment();

    return { owner, alice, bob, priceFeed, consumer, vault };
  }

  it("reads the latest ETH/USD price and scales it to 18 decimals", async function () {
    const { consumer } = await deployFixture();

    expect(await consumer.getLatestPrice18()).to.equal(ethers.parseEther("3500"));
  });

  it("returns the raw price and feed decimals", async function () {
    const { consumer } = await deployFixture();
    const result = await consumer.getLatestPrice();

    expect(result[0]).to.equal(BigInt(3500e8));
    expect(result[1]).to.equal(8);
  });

  it("reverts when the price is stale", async function () {
    const { owner, priceFeed, consumer } = await deployFixture();
    const latestBlock = await ethers.provider.getBlock("latest");
    const staleTimestamp = latestBlock.timestamp - 7200;

    await priceFeed.connect(owner).setLatestAnswer(BigInt(3500e8), staleTimestamp);

    await expect(consumer.getLatestPrice18()).to.be.reverted;
  });

  it("accepts ETH deposits and tracks balances", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).deposit({ value: ethers.parseEther("2") });

    expect(await vault.balances(alice.address)).to.equal(ethers.parseEther("2"));
  });

  it("quotes the USD value using the Chainlink price", async function () {
    const { vault } = await deployFixture();
    expect(await vault.quoteUsdValue(ethers.parseEther("2"))).to.equal(ethers.parseEther("7000"));
  });

  it("allows withdrawals when the ETH price is above the threshold", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).deposit({ value: ethers.parseEther("1") });

    await expect(() =>
      vault.connect(alice).withdraw(ethers.parseEther("0.4"))
    ).to.changeEtherBalances([vault, alice], [-ethers.parseEther("0.4"), ethers.parseEther("0.4")]);

    expect(await vault.balances(alice.address)).to.equal(ethers.parseEther("0.6"));
  });

  it("blocks withdrawals when the price falls below the threshold", async function () {
    const { owner, priceFeed, vault, alice } = await deployFixture();
    await vault.connect(alice).deposit({ value: ethers.parseEther("1") });
    await priceFeed.connect(owner).setLatestAnswer(BigInt(2500e8), (await ethers.provider.getBlock("latest")).timestamp);

    await expect(vault.connect(alice).withdraw(ethers.parseEther("0.1"))).to.be.revertedWith(
      "price below threshold"
    );
  });

  it("rejects over-withdrawals", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).deposit({ value: ethers.parseEther("0.2") });

    await expect(vault.connect(alice).withdraw(ethers.parseEther("0.3"))).to.be.revertedWith(
      "insufficient balance"
    );
  });

  it("supports multiple deposits from the same user", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).deposit({ value: ethers.parseEther("0.5") });
    await vault.connect(alice).deposit({ value: ethers.parseEther("1.25") });

    expect(await vault.balances(alice.address)).to.equal(ethers.parseEther("1.75"));
  });
});
