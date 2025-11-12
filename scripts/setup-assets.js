const hre = require("hardhat");
const { ethers } = hre;
require("dotenv").config();

const PRESETS = [
  {
    label: "BTC / USD",
    id: "BTC_USD",
    feedEnv: "CHAINLINK_BTC_USD",
    entryEnv: "BTC_ENTRY_FEE",
    feeEnv: "BTC_FEE_BPS",
    intervalEnv: "BTC_INTERVAL",
    defaults: { entry: "0.01", feeBps: 300, interval: 3600 }
  },
  {
    label: "ETH / USD",
    id: "ETH_USD",
    feedEnv: "CHAINLINK_ETH_USD",
    entryEnv: "ETH_ENTRY_FEE",
    feeEnv: "ETH_FEE_BPS",
    intervalEnv: "ETH_INTERVAL",
    defaults: { entry: "0.01", feeBps: 300, interval: 3600 }
  },
];

async function ensureSeeded(pool, assetIdBytes) {
  try {
    const round = await pool.getRound(assetIdBytes, 0);
    if (round.initialized) {
      return false; // already seeded
    }
  } catch (error) {
    // Round doesn't exist, proceed to seed
  }

  try {
    const tx = await pool.seedFirstRound(assetIdBytes);
    console.log(`   ↳ Seeding first round... tx: ${tx.hash}`);
    await tx.wait();
    return true;
  } catch (error) {
    console.error(`   ✗ Failed to seed round:`, error.message);
    throw error;
  }
}

function toBytes32(id) {
  return ethers.encodeBytes32String(id);
}

function parseEntry(value, fallback) {
  const target = value && value.trim().length > 0 ? value : fallback;
  return ethers.parseEther(target);
}

function parseNumber(value, fallback) {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

async function main() {
  const poolAddress = process.env.HELIOS_PARITY_POOL_ADDRESS;
  if (!poolAddress) {
    throw new Error("Set HELIOS_PARITY_POOL_ADDRESS in .env before running this script.");
  }

  const [caller] = await hre.ethers.getSigners();
  console.log("👤 Using deployer:", caller.address);

  const pool = await ethers.getContractAt("HeliosParityPool", poolAddress);
  const existingIds = new Set((await pool.assetIds()).map((id) => id.toLowerCase()));

  for (const preset of PRESETS) {
    const feed = process.env[preset.feedEnv];
    if (!feed) {
      console.log(`⚠️  Skipping ${preset.label}: ${preset.feedEnv} is not set in .env`);
      continue;
    }

    const entryFee = parseEntry(process.env[preset.entryEnv], preset.defaults.entry);
    const feeBps = parseNumber(process.env[preset.feeEnv], preset.defaults.feeBps);
    const interval = parseNumber(process.env[preset.intervalEnv], preset.defaults.interval);
    const assetIdBytes = toBytes32(preset.id);

    console.log(`\n🔧 Configuring ${preset.label} (${preset.id})`);
    console.log("   • Feed:", feed);
    console.log("   • Entry Fee (ETH):", ethers.formatEther(entryFee));
    console.log("   • Fee Bps:", feeBps);
    console.log("   • Interval (sec):", interval);

    if (!existingIds.has(assetIdBytes.toLowerCase())) {
      const tx = await pool.registerAsset(assetIdBytes, feed, entryFee, feeBps, interval);
      console.log(`   ↳ Registering asset... tx: ${tx.hash}`);
      await tx.wait();
      existingIds.add(assetIdBytes.toLowerCase());
    } else {
      console.log("   ↳ Asset already registered, skipping registerAsset");
    }

    const seededNow = await ensureSeeded(pool, assetIdBytes);
    if (seededNow) {
      console.log("   ↳ First hourly round seeded ✅");
    } else {
      console.log("   ↳ Round 0 already initialized");
    }
  }

  console.log("\n✅ Asset configuration complete.");
}

main().catch((error) => {
  console.error("Setup failed:", error);
  process.exit(1);
});
