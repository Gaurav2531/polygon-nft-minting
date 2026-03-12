# PolygonNFT — NFT Minting on Polygon Amoy

Simple NFT minting project using Solidity and Node.js.
The contract is deployed on Polygon Amoy and the API allows minting NFTs through a REST endpoint.

## Project Structure

- contracts/ — ERC721 smart contract
- api/ — Express server with mint endpoint
- test/ — Hardhat contract tests
- api/tests/ — Jest API tests

## Contract



Polygonscan:
https://amoy.polygonscan.com/address/0x1764b0403d4a3FC72C658385B90511AD02d78f87

## Setup

Install dependencies:

npm install  
cd api && npm install && cd ..

Create `.env` using `.env.example`:

RPC_URL=your_rpc_url  
CONTRACT_ADDRESS=0x1764b0403d4a3FC72C658385B90511AD02d78f87  
SERVER_PRIVATE_KEY=your_private_key  
PORT=3000

## Run API

cd api  
npm start

## Mint NFT

POST /mint

Example body:

{
 "walletAddress": "0xYourWallet"
}

Response:

{
 "success": true,
 "txHash": "0x...",
 "tokenId": 0
}

## Other endpoints

GET /status — returns supply and mint price  
GET /health — simple health check

## Tests

Contract tests:

npx hardhat test

API tests:

cd api  
npm test

## Notes

- Private key stored only in `.env`
- Basic rate limiting added
- Uses Polygon Amoy testnet (Mumbai deprecated)