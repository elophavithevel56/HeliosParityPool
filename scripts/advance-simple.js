const { ethers } = require("ethers");
require("dotenv").config();

const ABI = [
  "function manualAdvance(bytes32 assetId) external",
  "function getAsset(bytes32 assetId) external view returns (bool exists, bool active, address feed, uint256 entryFee, uint256 feeBps, uint256 interval, uint256 latestRound)",
  "function getRound(bytes32 assetId, uint256 roundIndex) external view returns (tuple(bool initialized, uint256 startTime, uint256 lockTime, uint256 settleTime, uint256 entryFee, uint256 prizePool, uint256 distributablePool, uint256 openPrice, uint256 closePrice, uint8 winningSide, bool settled, bool exposureReady, bool pushAll, uint256 winnerCount, uint256 totalEntries))"
];

const ASSETS = [
  { label: "BTC / USD", id: "BTC_USD" },
  { label: "ETH / USD", id: "ETH_USD" },
];

function toBytes32(str) {
  const hex = Buffer.from(str, 'utf8').toString('hex').padEnd(64, '0');
  return '0x' + hex;
}

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
  const pool = new ethers.Contract(process.env.HELIOS_PARITY_POOL_ADDRESS, ABI, wallet);

  console.log("👤 Caller:", wallet.address);
  console.log("🔄 Advancing rounds for pool:", process.env.HELIOS_PARITY_POOL_ADDRESS);

  for (const asset of ASSETS) {
    const assetId = toBytes32(asset.id);
    console.log(`\n=== ${asset.label} (${asset.id}) ===`);
    console.log(`    AssetId: ${assetId}`);

    try {
      const tx = await pool.manualAdvance(assetId);
      console.log(`   ↳ Advancing round... tx: ${tx.hash}`);
      const receipt = await tx.wait();
      console.log(`   ✅ Round advanced (gas: ${receipt.gasUsed.toString()})`);

      // Check new round
      const assetConfig = await pool.getAsset(assetId);
      const newRoundIndex = assetConfig.latestRound;
      const newRound = await pool.getRound(assetId, newRoundIndex);

      console.log(`   → New round index: ${newRoundIndex}`);
      console.log(`   → Lock time: ${new Date(Number(newRound.lockTime) * 1000).toISOString()}`);
      console.log(`   → Settle time: ${new Date(Number(newRound.settleTime) * 1000).toISOString()}`);
    } catch (error) {
      console.error(`   ✗ Failed:`, error.message);
    }
  }

  console.log("\n✅ Done");
}

main().catch(console.error);
