const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Vault", function () {
  async function deployFixture() {
    const [owner, alice, bob] = await ethers.getSigners();

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const asset = await MockERC20.deploy("Mock USD", "mUSD", owner.address);
    await asset.waitForDeployment();

    const Vault = await ethers.getContractFactory("Vault");
    const vault = await Vault.deploy(await asset.getAddress(), owner.address);
    await vault.waitForDeployment();

    for (const user of [owner, alice, bob]) {
      await asset.connect(owner).mint(user.address, ethers.parseEther("10000"));
      await asset.connect(user).approve(await vault.getAddress(), ethers.MaxUint256);
    }

    return { asset, vault, owner, alice, bob };
  }

  it("mints equal shares on the first deposit", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("100"), alice.address);

    expect(await vault.balanceOf(alice.address)).to.equal(ethers.parseEther("100"));
    expect(await vault.totalAssets()).to.equal(ethers.parseEther("100"));
  });

  it("supports mint by pulling the needed assets", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).mint(ethers.parseEther("50"), alice.address);

    expect(await vault.balanceOf(alice.address)).to.equal(ethers.parseEther("50"));
    expect(await vault.totalAssets()).to.equal(ethers.parseEther("50"));
  });

  it("withdraw burns the right number of shares", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("120"), alice.address);

    await vault.connect(alice).withdraw(ethers.parseEther("20"), alice.address, alice.address);

    expect(await vault.balanceOf(alice.address)).to.equal(ethers.parseEther("100"));
    expect(await vault.totalAssets()).to.equal(ethers.parseEther("100"));
  });

  it("redeem returns the matching amount of assets", async function () {
    const { vault, alice } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("80"), alice.address);

    await vault.connect(alice).redeem(ethers.parseEther("30"), alice.address, alice.address);

    expect(await vault.balanceOf(alice.address)).to.equal(ethers.parseEther("50"));
    expect(await vault.totalAssets()).to.equal(ethers.parseEther("50"));
  });

  it("harvest increases total assets without minting new shares", async function () {
    const { asset, vault, owner, alice } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("100"), alice.address);

    await vault.connect(owner).harvest(ethers.parseEther("20"));

    expect(await vault.totalAssets()).to.equal(ethers.parseEther("120"));
    expect(await vault.balanceOf(alice.address)).to.equal(ethers.parseEther("100"));
    expect(await vault.convertToAssets(ethers.parseEther("100"))).to.equal(
      ethers.parseEther("119.999999999999999999")
    );
    expect(await asset.balanceOf(await vault.getAddress())).to.equal(ethers.parseEther("120"));
  });

  it("convertToShares rounds down after yield accrues", async function () {
    const { vault, owner, alice } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("100"), alice.address);
    await vault.connect(owner).harvest(ethers.parseEther("50"));

    expect(await vault.convertToShares(ethers.parseEther("1"))).to.equal(
      ethers.parseEther("0.666666666666666666")
    );
  });

  it("new depositors receive fewer shares when the share price is higher", async function () {
    const { vault, owner, alice, bob } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("100"), alice.address);
    await vault.connect(owner).harvest(ethers.parseEther("100"));

    await vault.connect(bob).deposit(ethers.parseEther("100"), bob.address);

    expect(await vault.balanceOf(bob.address)).to.equal(ethers.parseEther("50"));
  });

  it("convertToAssets rounds down correctly for partial shares", async function () {
    const { vault, owner, alice } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("3"), alice.address);
    await vault.connect(owner).harvest(ethers.parseEther("1"));

    expect(await vault.convertToAssets(ethers.parseEther("1"))).to.equal(
      ethers.parseEther("1.333333333333333333")
    );
  });

  it("previewWithdraw asks for fewer shares when the share price has increased", async function () {
    const { vault, owner, alice } = await deployFixture();
    await vault.connect(alice).deposit(ethers.parseEther("100"), alice.address);
    await vault.connect(owner).harvest(ethers.parseEther("25"));

    expect(await vault.previewWithdraw(ethers.parseEther("25"))).to.equal(
      ethers.parseEther("20.000000000000000001")
    );
  });
});
