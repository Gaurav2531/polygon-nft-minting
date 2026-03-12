const { expect } = require("chai");
const { ethers }  = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
 
const MINT_PRICE = ethers.parseEther("1");
const MAX_SUPPLY = 5n;
const BASE_URI   = "ipfs://QmTestCID/";
 
async function deployFixture() {
  const [owner, minter, other] = await ethers.getSigners();
  const PolygonNFT = await ethers.getContractFactory("PolygonNFT");
  const nft = await PolygonNFT.deploy(owner.address, BASE_URI);
  await nft.waitForDeployment();
  return { nft, owner, minter, other };
}
 
describe("PolygonNFT", () => {
  describe("Deployment", () => {
    it("sets correct name and symbol", async () => {
      const { nft } = await loadFixture(deployFixture);
      expect(await nft.name()).to.equal("PolygonNFT");
      expect(await nft.symbol()).to.equal("PNFT");
    });
    it("sets correct owner", async () => {
      const { nft, owner } = await loadFixture(deployFixture);
      expect(await nft.owner()).to.equal(owner.address);
    });
    it("sets correct max supply", async () => {
      const { nft } = await loadFixture(deployFixture);
      expect(await nft.MAX_SUPPLY()).to.equal(MAX_SUPPLY);
    });
    it("sets default mint price of 1 POL", async () => {
      const { nft } = await loadFixture(deployFixture);
      expect(await nft.mintPrice()).to.equal(MINT_PRICE);
    });
    it("starts with zero minted tokens", async () => {
      const { nft } = await loadFixture(deployFixture);
      expect(await nft.totalSupply()).to.equal(0n);
    });
  });
 
  describe("Minting", () => {
    it("mints successfully with correct payment", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      const tx = await nft.connect(minter).mint(minter.address, { value: MINT_PRICE });
      await expect(tx).to.emit(nft, "Minted").withArgs(minter.address, 0n, MINT_PRICE);
      expect(await nft.ownerOf(0)).to.equal(minter.address);
    });
    it("assigns sequential token IDs starting at 0", async () => {
      const { nft, minter, other } = await loadFixture(deployFixture);
      await nft.connect(minter).mint(minter.address, { value: MINT_PRICE });
      await nft.connect(other).mint(other.address,   { value: MINT_PRICE });
      expect(await nft.ownerOf(0)).to.equal(minter.address);
      expect(await nft.ownerOf(1)).to.equal(other.address);
    });
    it("returns correct tokenURI", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await nft.connect(minter).mint(minter.address, { value: MINT_PRICE });
      expect(await nft.tokenURI(0)).to.equal(`${BASE_URI}0.json`);
    });
    it("contract balance increases after mint", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await nft.connect(minter).mint(minter.address, { value: MINT_PRICE });
      const bal = await ethers.provider.getBalance(await nft.getAddress());
      expect(bal).to.equal(MINT_PRICE);
    });
  });
 
  describe("Supply Limit", () => {
    async function mintAll(nft, signers) {
      for (let i = 0; i < 5; i++)
        await nft.connect(signers[i]).mint(signers[i].address, { value: MINT_PRICE });
    }
    it("allows minting up to MAX_SUPPLY", async () => {
      const { nft } = await loadFixture(deployFixture);
      await mintAll(nft, (await ethers.getSigners()).slice(1));
      expect(await nft.totalSupply()).to.equal(MAX_SUPPLY);
    });
    it("reverts when minting beyond MAX_SUPPLY", async () => {
      const { nft } = await loadFixture(deployFixture);
      const s = await ethers.getSigners();
      await mintAll(nft, s.slice(1));
      await expect(
        nft.connect(s[6]).mint(s[6].address, { value: MINT_PRICE })
      ).to.be.revertedWithCustomError(nft, "MaxSupplyReached");
    });
  });
 
  describe("Payment Validation", () => {
    it("reverts when payment is too low", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await expect(
        nft.connect(minter).mint(minter.address, { value: ethers.parseEther("0.5") })
      ).to.be.revertedWithCustomError(nft, "InsufficientPayment");
    });
    it("reverts when payment is too high", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await expect(
        nft.connect(minter).mint(minter.address, { value: ethers.parseEther("2") })
      ).to.be.revertedWithCustomError(nft, "InsufficientPayment");
    });
    it("reverts when no payment sent", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await expect(
        nft.connect(minter).mint(minter.address, { value: 0 })
      ).to.be.revertedWithCustomError(nft, "InsufficientPayment");
    });
  });
 
  describe("Owner-Only Permissions", () => {
    it("owner can update mint price", async () => {
      const { nft, owner } = await loadFixture(deployFixture);
      const newPrice = ethers.parseEther("2");
      await expect(nft.connect(owner).setMintPrice(newPrice))
        .to.emit(nft, "MintPriceUpdated").withArgs(MINT_PRICE, newPrice);
      expect(await nft.mintPrice()).to.equal(newPrice);
    });
    it("non-owner cannot update mint price", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await expect(
        nft.connect(minter).setMintPrice(ethers.parseEther("2"))
      ).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
    });
    it("owner can withdraw balance", async () => {
      const { nft, owner, minter } = await loadFixture(deployFixture);
      await nft.connect(minter).mint(minter.address, { value: MINT_PRICE });
      await expect(nft.connect(owner).withdraw())
        .to.emit(nft, "Withdrawn").withArgs(owner.address, MINT_PRICE);
    });
    it("non-owner cannot withdraw", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await expect(nft.connect(minter).withdraw())
        .to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
    });
    it("owner can update baseURI", async () => {
      const { nft, owner, minter } = await loadFixture(deployFixture);
      await nft.connect(owner).setBaseURI("https://api.example.com/");
      await nft.connect(minter).mint(minter.address, { value: MINT_PRICE });
      expect(await nft.tokenURI(0)).to.equal("https://api.example.com/0.json");
    });
    it("non-owner cannot update baseURI", async () => {
      const { nft, minter } = await loadFixture(deployFixture);
      await expect(
        nft.connect(minter).setBaseURI("https://evil.com/")
      ).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
    });
  });
 
  describe("ERC-721 Compliance", () => {
    it("supports ERC-721 interface", async () => {
      const { nft } = await loadFixture(deployFixture);
      expect(await nft.supportsInterface("0x80ac58cd")).to.be.true;
    });
    it("tokens can be transferred", async () => {
      const { nft, minter, other } = await loadFixture(deployFixture);
      await nft.connect(minter).mint(minter.address, { value: MINT_PRICE });
      await nft.connect(minter).transferFrom(minter.address, other.address, 0);
      expect(await nft.ownerOf(0)).to.equal(other.address);
    });
  });
});
