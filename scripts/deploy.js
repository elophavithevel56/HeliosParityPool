const hre = require("hardhat");
require("dotenv").config();

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("🚀 Deploying HeliosParityPool v2 to Sepolia with:", deployer.address);

  const HeliosParityPool = await hre.ethers.getContractFactory("HeliosParityPool");
  const heliosParityPool = await HeliosParityPool.deploy(deployer.address);

  await heliosParityPool.waitForDeployment();

  const contractAddress = await heliosParityPool.getAddress();

  console.log("");
  console.log("✅ HeliosParityPool deployed to:", contractAddress);
  console.log("   • Controller/Fee recipient:", deployer.address);
  console.log("");
  console.log("📝 NEXT STEPS");
  console.log("1. Add the address above to HELIOS_PARITY_POOL_ADDRESS inside .env");
  console.log("2. Provide Chainlink feed addresses (BTC/ETH/BNB/SOL) in .env");
  console.log("3. Run: npx hardhat run scripts/setup-assets.js --network sepolia");
  console.log("   → This registers assets, seeds the first hourly market, and reads opening prices.");
  console.log("4. Configure Chainlink Automation (or your keeper) to call performUpkeep per asset.");
  console.log("5. Start the relayer worker to listen for ExposureRequested events and submit decrypt proofs.");
  console.log("");
  console.log("📌 Key on-chain functions available now:");
  console.log("   - registerAsset(bytes32 assetId, address feed, uint256 entryFee, uint256 feeBps, uint256 interval)");
  console.log("   - seedFirstRound(bytes32 assetId)");
  console.log("   - enterRound(bytes32 assetId, uint256 roundIndex, externalEuint8 choice, bytes proof)");
  console.log("   - submitExposureTotals(bytes32 assetId, uint256 roundIndex, uint64 upVotes, uint64 downVotes, bytes proof)");
  console.log("   - claimPrize(bytes32 assetId, uint256 roundIndex, uint8 clearChoice, bytes proof)");
  console.log("   - claimRefund(bytes32 assetId, uint256 roundIndex)");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
