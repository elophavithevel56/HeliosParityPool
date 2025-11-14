const hre = require("hardhat");

async function main() {
  const feedAddress = "0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43"; // BTC/USD Sepolia
  
  const feed = await hre.ethers.getContractAt(
    ["function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)"],
    feedAddress
  );
  
  try {
    const [roundId, answer, startedAt, updatedAt, answeredInRound] = await feed.latestRoundData();
    console.log("BTC/USD Price Feed Result:");
    console.log("  Round ID:", roundId.toString());
    console.log("  Answer:", answer.toString());
    console.log("  Started At:", new Date(Number(startedAt) * 1000).toISOString());
    console.log("  Updated At:", new Date(Number(updatedAt) * 1000).toISOString());
    console.log("  Answered In Round:", answeredInRound.toString());
  } catch (error) {
    console.error("Error reading price feed:", error.message);
  }
}

main().catch(console.error);
