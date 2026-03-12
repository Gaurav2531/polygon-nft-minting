function errorHandler(err, req, res, _next) {
  console.error("[Error]", err.message || err);
  if (err.code === "CALL_EXCEPTION" || err.reason) {
    const reason = err.reason || "Contract reverted";
    return res.status(revertToStatus(reason)).json({
      success: false, error: "Contract Error", message: humanise(reason),
    });
  }
  if (err.code === "NETWORK_ERROR" || err.code === "SERVER_ERROR") {
    return res.status(503).json({
      success: false, error: "Network Error",
      message: "Could not reach the blockchain node. Try again later.",
    });
  }
  if (err.code === "INSUFFICIENT_FUNDS") {
    return res.status(500).json({
      success: false, error: "Server Error",
      message: "Server wallet has insufficient funds.",
    });
  }
  res.status(err.statusCode || 500).json({
    success: false, error: "Internal Server Error", message: err.message,
  });
}
 
function revertToStatus(r) {
  if (r.includes("MaxSupplyReached"))    return 409;
  if (r.includes("InsufficientPayment")) return 402;
  if (r.includes("ZeroAddress"))         return 400;
  return 400;
}
 
function humanise(r) {
  if (r.includes("MaxSupplyReached"))    return "All NFTs have been minted.";
  if (r.includes("InsufficientPayment")) return "Incorrect mint price sent.";
  if (r.includes("ZeroAddress"))         return "Recipient cannot be zero address.";
  return r;
}
 
module.exports = errorHandler;
