const request    = require("supertest");
const app        = require("../server");
const blockchain = require("../services/blockchainService");
 
jest.mock("../services/blockchainService", () => ({
  mintNFT:         jest.fn(),
  getContractInfo: jest.fn(),
}));
 
const VALID = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const HASH  = "0xabc123def456abc123def456abc123def456abc123def456abc123def456abc1";
 
describe("POST /mint", () => {
  beforeEach(() => jest.clearAllMocks());
 
  it("200 — success", async () => {
    blockchain.mintNFT.mockResolvedValue({ txHash: HASH, tokenId: 0 });
    const res = await request(app).post("/mint").send({ walletAddress: VALID });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, txHash: HASH, tokenId: 0 });
  });
 
  it("400 — missing walletAddress", async () => {
    const res = await request(app).post("/mint").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation Error");
  });
 
  it("400 — invalid walletAddress", async () => {
    const res = await request(app).post("/mint").send({ walletAddress: "notanaddress" });
    expect(res.status).toBe(400);
  });
 
  it("does not call blockchain on bad input", async () => {
    await request(app).post("/mint").send({ walletAddress: "bad" });
    expect(blockchain.mintNFT).not.toHaveBeenCalled();
  });
 
  it("409 — max supply reached", async () => {
    blockchain.mintNFT.mockRejectedValue(
      Object.assign(new Error("MaxSupplyReached"), { code: "CALL_EXCEPTION", reason: "MaxSupplyReached" })
    );
    const res = await request(app).post("/mint").send({ walletAddress: VALID });
    expect(res.status).toBe(409);
  });
 
  it("503 — network error", async () => {
    blockchain.mintNFT.mockRejectedValue(
      Object.assign(new Error("net"), { code: "NETWORK_ERROR" })
    );
    const res = await request(app).post("/mint").send({ walletAddress: VALID });
    expect(res.status).toBe(503);
  });
 
  it("500 — unexpected error", async () => {
    blockchain.mintNFT.mockRejectedValue(new Error("Unexpected"));
    const res = await request(app).post("/mint").send({ walletAddress: VALID });
    expect(res.status).toBe(500);
  });
});
 
describe("GET /status", () => {
  it("returns contract info", async () => {
    blockchain.getContractInfo.mockResolvedValue({
      mintPrice: "1.0", totalSupply: 0, remainingSupply: 5, maxSupply: 5
    });
    const res = await request(app).get("/status");
    expect(res.status).toBe(200);
    expect(res.body.maxSupply).toBe(5);
  });
});
 
describe("GET /health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});
