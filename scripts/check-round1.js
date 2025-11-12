const { ethers } = require("ethers");
require("dotenv").config();

const ABI = [
  "function getRound(bytes32 assetId, uint256 roundIndex) external view returns (tuple(bool initialized, uint256 startTime, uint256 lockTime, uint256 settleTime, uint256 entryFee, uint256 prizePool, uint256 distributablePool, uint256 openPrice, uint256 closePrice, uint8 winningSide, bool settled, bool exposureReady, bool pushAll, uint256 winnerCount, uint256 totalEntries))"
];

function toBytes32(str) {
  const hex = Buffer.from(str, 'utf8').toString('hex').padEnd(64, '0');
  return '0x' + hex;
}

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  const pool = new ethers.Contract(process.env.HELIOS_PARITY_POOL_ADDRESS, ABI, provider);

  const now = (await provider.getBlock('latest')).timestamp;
  console.log("Current time:", new Date(now * 1000).toISOString());
  console.log();

  for (const assetName of ["BTC_USD", "ETH_USD"]) {
    const assetId = toBytes32(assetName);
    const round = await pool.getRound(assetId, 1);

    console.log(`=== ${assetName} Round 1 ===`);
    console.log("  Initialized:", round.initialized);
    console.log("  Start time:", new Date(Number(round.startTime) * 1000).toISOString());
    console.log("  Lock time: ", new Date(Number(round.lockTime) * 1000).toISOString());
    console.log("  Settle time:", new Date(Number(round.settleTime) * 1000).toISOString());
    console.log("  Settled:", round.settled);
    console.log("  Can enter now?:", now < Number(round.lockTime) && !round.settled);
    console.log("  Time until lock:", Math.max(0, Number(round.lockTime) - now), "seconds");
    console.log();
  }
}

main().catch(console.error);
