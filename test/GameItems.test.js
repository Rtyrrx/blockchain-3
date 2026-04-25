const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GameItems", function () {
  async function deployFixture() {
    const [owner, player, other] = await ethers.getSigners();
    const GameItems = await ethers.getContractFactory("GameItems");
    const gameItems = await GameItems.deploy(
      "https://example.com/metadata/{id}.json",
      owner.address
    );
    await gameItems.waitForDeployment();

    const Receiver = await ethers.getContractFactory("MockERC1155Receiver");
    const receiver = await Receiver.deploy();
    await receiver.waitForDeployment();

    const RejectingReceiver = await ethers.getContractFactory("RejectingReceiver");
    const rejectingReceiver = await RejectingReceiver.deploy();
    await rejectingReceiver.waitForDeployment();

    return { gameItems, owner, player, other, receiver, rejectingReceiver };
  }

  it("returns the ERC-1155 metadata template URI", async function () {
    const { gameItems } = await deployFixture();
    expect(await gameItems.uri(1)).to.equal("https://example.com/metadata/{id}.json");
  });

  it("lets the owner mint fungible resources", async function () {
    const { gameItems, owner, player } = await deployFixture();
    await gameItems.connect(owner).mint(player.address, 1, 500, "0x");

    expect(await gameItems.balanceOf(player.address, 1)).to.equal(500);
  });

  it("rejects minting from a non-owner", async function () {
    const { gameItems, player, other } = await deployFixture();

    await expect(
      gameItems.connect(player).mint(other.address, 1, 1, "0x")
    ).to.be.reverted;
  });

  it("supports owner batch minting", async function () {
    const { gameItems, owner, player } = await deployFixture();
    await gameItems.connect(owner).mintBatch(player.address, [1, 2, 3], [100, 200, 300], "0x");

    expect(await gameItems.balanceOf(player.address, 1)).to.equal(100);
    expect(await gameItems.balanceOf(player.address, 2)).to.equal(200);
    expect(await gameItems.balanceOf(player.address, 3)).to.equal(300);
  });

  it("supports safeTransferFrom to an EOA", async function () {
    const { gameItems, owner, player, other } = await deployFixture();
    await gameItems.connect(owner).mint(player.address, 1, 50, "0x");

    await gameItems.connect(player).safeTransferFrom(player.address, other.address, 1, 20, "0x");

    expect(await gameItems.balanceOf(player.address, 1)).to.equal(30);
    expect(await gameItems.balanceOf(other.address, 1)).to.equal(20);
  });

  it("supports safeBatchTransferFrom to a receiver contract", async function () {
    const { gameItems, owner, player, receiver } = await deployFixture();
    await gameItems.connect(owner).mintBatch(player.address, [1, 2], [40, 60], "0x");

    await gameItems
      .connect(player)
      .safeBatchTransferFrom(player.address, await receiver.getAddress(), [1, 2], [10, 20], "0x");

    expect(await gameItems.balanceOf(await receiver.getAddress(), 1)).to.equal(10);
    expect(await gameItems.balanceOf(await receiver.getAddress(), 2)).to.equal(20);
  });

  it("reverts when transferring to a contract that does not implement ERC1155Receiver", async function () {
    const { gameItems, owner, player, rejectingReceiver } = await deployFixture();
    await gameItems.connect(owner).mint(player.address, 1, 10, "0x");

    await expect(
      gameItems
        .connect(player)
        .safeTransferFrom(player.address, await rejectingReceiver.getAddress(), 1, 1, "0x")
    ).to.be.reverted;
  });

  it("crafts a Legendary Sword by burning Gold and Iron", async function () {
    const { gameItems, owner, player } = await deployFixture();
    await gameItems.connect(owner).mintBatch(player.address, [1, 3], [150, 50], "0x");

    await gameItems.connect(player).craft(1001);

    expect(await gameItems.balanceOf(player.address, 1)).to.equal(50);
    expect(await gameItems.balanceOf(player.address, 3)).to.equal(30);
    expect(await gameItems.balanceOf(player.address, 1001)).to.equal(1);
  });

  it("crafts a Dragon Shield by burning Wood and Iron", async function () {
    const { gameItems, owner, player } = await deployFixture();
    await gameItems.connect(owner).mintBatch(player.address, [2, 3], [200, 100], "0x");

    await gameItems.connect(player).craft(1002);

    expect(await gameItems.balanceOf(player.address, 2)).to.equal(80);
    expect(await gameItems.balanceOf(player.address, 3)).to.equal(65);
    expect(await gameItems.balanceOf(player.address, 1002)).to.equal(1);
  });

  it("reverts crafting when the resource balance is too low", async function () {
    const { gameItems, owner, player } = await deployFixture();
    await gameItems.connect(owner).mint(player.address, 1, 99, "0x");

    await expect(gameItems.connect(player).craft(1001)).to.be.reverted;
  });
});
