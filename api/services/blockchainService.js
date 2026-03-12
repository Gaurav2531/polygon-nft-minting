const { ethers } = require("ethers");
 
const CONTRACT_ABI = [
  "function mint(address to) external payable returns (uint256)",
  "function mintPrice() external view returns (uint256)",
  "function totalSupply() external view returns (uint256)",
  "function remainingSupply() external view returns (uint256)",
  "function MAX_SUPPLY() external view returns (uint256)",
  "event Minted(address indexed to, uint256 indexed tokenId, uint256 pricePaid)",
];
 
class BlockchainService {
  constructor() {
    this._provider = null;
    this._wallet   = null;
    this._contract = null;
  }
 
  _init() {
    if (this._contract) return;
    // Reads from .env — no credentials in this file
    const rpcUrl          = process.env.RPC_URL;
    const privateKey      = process.env.SERVER_PRIVATE_KEY;
    const contractAddress = process.env.CONTRACT_ADDRESS;
    if (!rpcUrl || !privateKey || !contractAddress) {
      throw new Error("Missing env vars: RPC_URL, SERVER_PRIVATE_KEY, CONTRACT_ADDRESS");
    }
    this._provider = new ethers.JsonRpcProvider(rpcUrl, {
  chainId: 80002,
  name: "polygon-amoy"
});
    this._wallet   = new ethers.Wallet(privateKey, this._provider);
    this._contract = new ethers.Contract(contractAddress, CONTRACT_ABI, this._wallet);
  }
 
  async mintNFT(recipientAddress) {
    this._init();
    const mintPrice   = await this._contract.mintPrice();
    const gasEstimate = await this._contract.mint.estimateGas(
      recipientAddress, { value: mintPrice }
    );
    const tx = await this._contract.mint(recipientAddress, {
      value:    mintPrice,
      gasLimit: (gasEstimate * 120n) / 100n,
    });
    const receipt = await tx.wait(1);
    const mintedEvent = receipt.logs
      .map(log => { try { return this._contract.interface.parseLog(log); } catch { return null; } })
      .find(e => e && e.name === "Minted");
    return {
      txHash:  receipt.hash,
      tokenId: mintedEvent ? Number(mintedEvent.args.tokenId) : null,
    };
  }
 
  async getContractInfo() {
    this._init();
    const [mintPrice, totalSupply, remainingSupply, maxSupply] = await Promise.all([
      this._contract.mintPrice(),
      this._contract.totalSupply(),
      this._contract.remainingSupply(),
      this._contract.MAX_SUPPLY(),
    ]);
    return {
      mintPrice:       ethers.formatEther(mintPrice),
      totalSupply:     Number(totalSupply),
      remainingSupply: Number(remainingSupply),
      maxSupply:       Number(maxSupply),
    };
  }
 
  _setContract(mock) { this._contract = mock; }
}
 
module.exports = new BlockchainService();
