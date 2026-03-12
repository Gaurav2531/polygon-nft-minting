const express    = require("express");
const router     = express.Router();
const blockchain = require("../services/blockchainService");
const { validateMint } = require("../middleware/validate");
 
router.post("/mint", validateMint, async (req, res, next) => {
  try {
    const { walletAddress } = req.body;
    console.log(`[Mint] Request — recipient: ${walletAddress}`);
    const { txHash, tokenId } = await blockchain.mintNFT(walletAddress);
    console.log(`[Mint] Success — txHash: ${txHash}, tokenId: ${tokenId}`);
    return res.status(200).json({ success: true, txHash, tokenId });
  } catch (err) { next(err); }
});
 
router.get("/status", async (req, res, next) => {
  try {
    const info = await blockchain.getContractInfo();
    return res.status(200).json({ success: true, ...info });
  } catch (err) { next(err); }
});
 
module.exports = router;
