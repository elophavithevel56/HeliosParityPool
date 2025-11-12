const hre = require("hardhat");
const { ethers } = hre;
require("dotenv").config();

const ASSETS = [
  { label: "BTC / USD", id: "BTC_USD" },
  { label: "ETH / USD", id: "ETH_USD" },
];

function toBytes32(id) {
  return ethers.encodeBytes32String(id);
}

async function main() {
  const poolAddress = process.env.HELIOS_PARITY_POOL_ADDRESS;
  if (!poolAddress) {
    throw new Error("Set HELIOS_PARITY_POOL_ADDRESS in .env");
  }

  const [caller] = await hre.ethers.getSigners();
  console.log("👤 Caller:", caller.address);
  console.log("🔄 Advancing rounds for pool:", poolAddress);

  const pool = await ethers.getContractAt("HeliosParityPool", poolAddress);

  for (const asset of ASSETS) {
    console.log(`\n=== ${asset.label} (${asset.id}) ===`);
    const assetId = toBytes32(asset.id);

    try {
      const tx = await pool.manualAdvance(assetId);
      console.log(`   ↳ Advancing round... tx: ${tx.hash}`);
      await tx.wait();
      console.log(`   ✅ Round advanced successfully`);

      // Check new round
      const assetConfig = await pool.getAsset(assetId);
      const newRoundIndex = assetConfig.latestRound;
      const newRound = await pool.getRound(assetId, newRoundIndex);

      console.log(`   → New round index: ${newRoundIndex}`);
      console.log(`   → Lock time: ${new Date(Number(newRound.lockTime) * 1000).toISOString()}`);
      console.log(`   → Settle time: ${new Date(Number(newRound.settleTime) * 1000).toISOString()}`);
    } catch (error) {
      console.error(`   ✗ Failed to advance:`, error.message);
    }
  }

  console.log("\n✅ Round advancement complete");
}

main().catch((error) => {
  console.error("Advance failed:", error);
  process.exit(1);
});
