require("dotenv").config({ path: "../.env" });
 
const express   = require("express");
const helmet    = require("helmet");
const morgan    = require("morgan");
const rateLimit = require("express-rate-limit");
const nftRoutes    = require("./routes/nft");
const errorHandler = require("./middleware/errorHandler");
 
const app  = express();
const PORT = process.env.PORT || 3000;
 
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
if (process.env.NODE_ENV !== "test") app.use(morgan("combined"));
 
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 20,
  message: { success: false, error: "Too Many Requests" },
});
app.use("/mint", limiter);
 
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", time: new Date().toISOString() });
});
 
app.use("/", nftRoutes);
app.use((_req, res) => res.status(404).json({ success: false, error: "Not Found" }));
app.use(errorHandler);
 
if (require.main === module) {
  app.listen(PORT, () => {
   console.log(`API running at http://localhost:${PORT}`);
    console.log(`   Contract : ${process.env.CONTRACT_ADDRESS}`);
    console.log(`   Network  : ${process.env.RPC_URL}\n`);
  });
}
 
module.exports = app;
