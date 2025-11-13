const { ethers } = require("ethers");
require("dotenv").config();

const ABI = [
  "function owner() external view returns (address)"
];

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  const pool = new ethers.Contract(process.env.HELIOS_PARITY_POOL_ADDRESS, ABI, provider);

  const owner = await pool.owner();
  console.log("Contract owner:", owner);

  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY);
  console.log("Current wallet:", wallet.address);
  console.log("Is owner?:", owner.toLowerCase() === wallet.address.toLowerCase());
}

main().catch(console.error);
