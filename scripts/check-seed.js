const hre = require("hardhat");
const { ethers } = hre;
require("dotenv").config();

const PRESETS = [
  { label: "BTC / USD", id: "BTC_USD" },
  { label: "ETH / USD", id: "ETH_USD" },
];

const SEED_ON_MISSING = process.env.SEED_ON_MISSING !== "false";

async function readRound(pool, assetIdBytes, idx) {
  try {
    const round = await pool.getRound(assetIdBytes, idx);
    return round;
  } catch (err) {
    return null;
  }
}

function toBytes32(id) {
  return ethers.encodeBytes32String(id);
}

function fmtTs(ts) {
  return `${ts} (${new Date(Number(ts) * 1000).toISOString()})`;
}

async function main() {
  const poolAddress = process.env.HELIOS_PARITY_POOL_ADDRESS;
  if (!poolAddress) throw new Error("Set HELIOS_PARITY_POOL_ADDRESS in .env");

  const [caller] = await hre.ethers.getSigners();
  console.log("🔍 Checking pool:", poolAddress);
  console.log("👤 Caller:", caller.address);
  console.log("Auto-seed missing round0:", SEED_ON_MISSING ? "YES" : "NO");

  const pool = await ethers.getContractAt("HeliosParityPool", poolAddress);
  const now = Math.floor(Date.now() / 1000);

  for (const preset of PRESETS) {
    console.log(`\n=== ${preset.label} (${preset.id}) ===`);
    const assetId = toBytes32(preset.id);
    try {
      const asset = await pool.getAsset(assetId);
      console.log("exists:", asset.exists, "active:", asset.active, "feed:", asset.feed);
      console.log("entryFee:", ethers.formatEther(asset.entryFee), "feeBps:", asset.feeBps.toString(), "interval:", asset.interval.toString());
      console.log("latestRound index:", asset.latestRound.toString());

      const round0 = await readRound(pool, assetId, 0);
      if (!round0) {
        console.log("⚠️  round 0 not found.");
        if (SEED_ON_MISSING) {
          const tx = await pool.seedFirstRound(assetId);
          console.log("   ↳ Seeding round0 tx:", tx.hash);
          await tx.wait();
          console.log("   ✅ round0 seeded.");
        }
        continue;
      }
      console.log("round0.initialized:", round0.initialized);
      console.log("start:", fmtTs(round0.startTime));
      console.log("lock :", fmtTs(round0.lockTime), " (now", now, ")");
      console.log("settle:", fmtTs(round0.settleTime));
      console.log("settled:", round0.settled, "pushAll:", round0.pushAll, "exposureReady:", round0.exposureReady);
      console.log("prizePool:", ethers.formatEther(round0.prizePool));
    } catch (err) {
      console.log("⚠️  getAsset failed:", err.message);
    }
  }
}

main().catch((err) => {
  console.error("Check failed:", err);
  process.exit(1);
});
