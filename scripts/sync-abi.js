const fs = require("fs");
const path = require("path");

const artifactPath = path.join(__dirname, "../artifacts/contracts/HeliosParityPool.sol/HeliosParityPool.json");
const contractsPath = path.join(__dirname, "../dapp/src/config/contracts.ts");

console.log("📋 Syncing ABI from artifacts to frontend...");

// Read the artifact
const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
const abi = artifact.abi;

console.log(`   Found ${abi.length} ABI entries in artifact`);

// Read the current contracts.ts file
let contractsContent = fs.readFileSync(contractsPath, "utf8");

// Extract everything before the ABI array
const abiStart = contractsContent.indexOf("export const HELIOS_PARITY_POOL_ABI = [");
const beforeABI = contractsContent.substring(0, abiStart);

// Format the new content
const newContent = beforeABI +
  "export const HELIOS_PARITY_POOL_ABI = " +
  JSON.stringify(abi, null, 2) +
  " as const;\n";

// Write back
fs.writeFileSync(contractsPath, newContent, "utf8");

console.log("✅ ABI synced successfully to dapp/src/config/contracts.ts");
console.log(`   Total functions: ${abi.filter(item => item.type === 'function').length}`);
console.log(`   Total events: ${abi.filter(item => item.type === 'event').length}`);
