const Joi = require("joi");
const { ethers } = require("ethers");
 
const ethereumAddress = Joi.string().custom((value, helpers) => {
  if (!ethers.isAddress(value)) return helpers.error("any.invalid");
  return ethers.getAddress(value);
}, "Ethereum address");
 
const mintSchema = Joi.object({
  walletAddress: ethereumAddress.required().messages({
    "any.required": '"walletAddress" is required',
    "any.invalid":  '"walletAddress" must be a valid Ethereum address',
  }),
});
 
function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false, stripUnknown: true,
    });
    if (error) {
      return res.status(400).json({
        success: false,
        error:   "Validation Error",
        details: error.details.map(d => d.message),
      });
    }
    req.body = value;
    next();
  };
}
 
module.exports = { validateMint: validate(mintSchema) };
