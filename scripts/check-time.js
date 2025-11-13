const { ethers } = require("ethers");
require("dotenv").config();

const ABI = [
  "function getAsset(bytes32 assetId) external view returns (bool exists, bool active, address feed, uint256 entryFee, uint256 feeBps, uint256 interval, uint256 latestRound)",
  "function getRound(bytes32 assetId, uint256 roundIndex) external view returns (tuple(bool initialized, uint256 startTime, uint256 lockTime, uint256 settleTime, uint256 entryFee, uint256 prizePool, uint256 distributablePool, uint256 openPrice, uint256 closePrice, uint8 winningSide, bool settled, bool exposureReady, bool pushAll, uint256 winnerCount, uint256 totalEntries))"
];

function toBytes32(str) {
  const hex = Buffer.from(str, 'utf8').toString('hex').padEnd(64, '0');
  return '0x' + hex;
}

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  const pool = new ethers.Contract(process.env.HELIOS_PARITY_POOL_ADDRESS, ABI, provider);

  const latestBlock = await provider.getBlock('latest');
  const blockTime = latestBlock.timestamp;

  console.log("Current block number:", latestBlock.number);
  console.log("Current block timestamp:", blockTime);
  console.log("Current block time (UTC):", new Date(blockTime * 1000).toISOString());
  console.log();

  const assetId = toBytes32("BTC_USD");
  const asset = await pool.getAsset(assetId);
  const round = await pool.getRound(assetId, asset.latestRound);

  console.log("BTC_USD Round", asset.latestRound.toString());
  console.log("  Settle time:", Number(round.settleTime), "->", new Date(Number(round.settleTime) * 1000).toISOString());
  console.log("  Block time: ", blockTime, "->", new Date(blockTime * 1000).toISOString());
  console.log("  Diff (seconds):", blockTime - Number(round.settleTime));
  console.log("  Can advance?:", blockTime >= Number(round.settleTime));
  console.log("  Settled?:", round.settled);
}

main().catch(console.error);
