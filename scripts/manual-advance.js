const { ethers } = require("ethers");
require("dotenv").config();

async function main() {
  const poolAddress = process.env.HELIOS_PARITY_POOL_ADDRESS;
  if (!poolAddress) {
    throw new Error("Missing HELIOS_PARITY_POOL_ADDRESS in .env");
  }

  const assetArg = process.env.ASSET || process.argv[2];
  if (!assetArg) {
    throw new Error("Usage: ASSET=BTC_USD node scripts/manual-advance.js");
  }

  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
  const abi = require("../artifacts/contracts/HeliosParityPool.sol/HeliosParityPool.json").abi;

  const pool = new ethers.Contract(poolAddress, abi, wallet);
  const assetId = ethers.encodeBytes32String(assetArg);

  console.log(`🔧 manualAdvance(${assetArg}) using ${wallet.address}`);

  const tx = await pool.manualAdvance(assetId);
  console.log(`   ↳ tx: ${tx.hash}`);
  await tx.wait();
  console.log("✅ advance complete");
}

main().catch((err) => {
  console.error("manual-advance failed:", err);
  process.exit(1);
});
