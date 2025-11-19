# HeliosParityPool - FHE-Powered Price Prediction Platform

<div align="center">

**A privacy-preserving price prediction game built with Zama's fhEVM technology**

[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-blue)](https://soliditylang.org/)
[![fhEVM](https://img.shields.io/badge/fhEVM-0.9.1-purple)](https://docs.zama.ai/fhevm)
[![Chainlink](https://img.shields.io/badge/Chainlink-Integrated-red)](https://chain.link/)
[![Sepolia](https://img.shields.io/badge/Network-Sepolia-yellow)](https://sepolia.etherscan.io/)

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [How It Works](#how-it-works)
- [Smart Contract](#smart-contract)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Game Flow](#game-flow)
- [Security & Privacy](#security--privacy)

---

## 🎯 Overview

**HeliosParityPool** is an innovative blockchain-based prediction platform where users bet on whether cryptocurrency prices will go **UP** or **DOWN** within a fixed time window. What makes it unique is the integration of **Fully Homomorphic Encryption (FHE)** using Zama's fhEVM, ensuring that all betting choices remain completely private until the round settles.

### Why HeliosParityPool?

- **🔒 Privacy-First**: Your prediction choices are encrypted on-chain using FHE - nobody can see what you bet until after the round ends
- **⚡ Real-Time Pricing**: Chainlink price feeds provide accurate, tamper-proof price data
- **🤖 Automated Rounds**: Chainlink Automation ensures rounds advance automatically without manual intervention
- **💰 Fair Distribution**: Winners split the prize pool proportionally, with transparent fee structures
- **🌐 Multi-Asset Support**: Bet on BTC, ETH, and other major cryptocurrencies

---

## ✨ Key Features

### 1. **Fully Homomorphic Encryption (FHE)**
- User predictions are encrypted using `euint8` (encrypted uint8)
- Vote tallies (`upCountEnc`, `downCountEnc`) accumulate as encrypted `euint64` values
- No one can observe betting patterns until decryption is triggered post-settlement
- Individual bet choices remain private via FHE access control

### 2. **Chainlink Integration**
- **Price Feeds**: Real-time BTC/USD and ETH/USD price data from Chainlink oracles
- **Automation**: Automatic round advancement using Chainlink Keepers
- Eliminates central points of failure and ensures trustless operation

### 3. **Flexible Round System**
- Each asset (BTC, ETH, etc.) runs independent hourly rounds
- Players enter before `lockTime`, settlement happens at `settleTime`
- Winning side determined by comparing `openPrice` vs `closePrice`
- Support for refunds if only one side participates (pushAll scenario)

### 4. **Transparent Economics**
- Configurable entry fees per asset
- Platform fee (default 300 basis points = 3%)
- Fair prize distribution among winners
- Built-in fee recipient management

---

## 🏗 Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                       User Interface Layer                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Place Bet   │  │  View Rounds │  │ Claim Prizes │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└───────────────────────┬─────────────────────────────────────────┘
                        │ React + Vite + TypeScript
                        │ RainbowKit + Wagmi
┌───────────────────────▼─────────────────────────────────────────┐
│                    Smart Contract Layer                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         HeliosParityPool.sol (Main Contract)             │   │
│  │  • Asset Management (registerAsset, updateAsset)         │   │
│  │  • Round Lifecycle (seedFirstRound, enterRound, settle)  │   │
│  │  • FHE Operations (encrypted betting, exposure reveal)   │   │
│  │  • Prize Distribution (claimPrize, claimRefund)          │   │
│  └──────────────────────────────────────────────────────────┘   │
└───────┬───────────────────────────┬─────────────────────────────┘
        │                           │
┌───────▼─────────┐         ┌───────▼──────────┐
│  Zama fhEVM     │         │ Chainlink Oracle │
│  ┌───────────┐  │         │  ┌────────────┐  │
│  │ FHE Lib   │  │         │  │Price Feeds │  │
│  │ euint8/64 │  │         │  │ BTC/ETH    │  │
│  │ Encrypt   │  │         │  │ Automation │  │
│  │ Decrypt   │  │         │  └────────────┘  │
│  └───────────┘  │         └──────────────────┘
└─────────────────┘
```

### Contract Architecture

```
HeliosParityPool
├── Asset Management
│   ├── registerAsset()      // Admin registers new trading pairs
│   ├── updateAsset()        // Modify asset parameters
│   └── getAsset()           // Query asset configuration
│
├── Round Lifecycle
│   ├── seedFirstRound()     // Initialize first round with opening price
│   ├── manualAdvance()      // Admin trigger new round (also via Automation)
│   ├── enterRound()         // User places encrypted bet (UP/DOWN)
│   ├── settleRound()        // Settle round with closing price
│   └── getRound()           // Query round details
│
├── FHE Privacy Operations
│   ├── Encrypted Betting    // User choice stored as euint8
│   ├── Encrypted Tallying   // upCountEnc/downCountEnc as euint64
│   ├── requestEntryReveal() // Make user's choice decryptable
│   └── submitExposureTotals() // Submit decrypted vote counts
│
├── Prize & Refund System
│   ├── claimPrize()         // Winners claim proportional share
│   └── claimRefund()        // Get refund if round is pushAll
│
└── Chainlink Integration
    ├── checkUpkeep()        // Monitor if rounds need advancement
    ├── performUpkeep()      // Execute automatic round progression
    └── _readPrice()         // Fetch latest price from oracle
```

---

## 🎮 How It Works

### Player Journey

```mermaid
graph LR
    A[Connect Wallet] --> B[Choose Asset]
    B --> C[View Active Round]
    C --> D{Make Prediction}
    D -->|UP| E[Encrypt & Submit]
    D -->|DOWN| E
    E --> F[Wait for Lock Time]
    F --> G[Round Settles]
    G --> H{Check Result}
    H -->|Winner| I[Request Reveal]
    I --> J[Claim Prize]
    H -->|Loser| K[No Action]
    H -->|PushAll| L[Claim Refund]
```

### Round State Machine

```
┌─────────────┐
│   CREATED   │  Owner calls seedFirstRound()
│  (Round 0)  │  Opening price recorded
└──────┬──────┘
       │
       ▼
┌─────────────┐
│    OPEN     │  Players call enterRound() with encrypted choice
│  (Betting)  │  Entry fee: 0.001-0.01 ETH per bet
└──────┬──────┘  Vote tallies accumulate as euint64
       │
       │ lockTime reached
       ▼
┌─────────────┐
│   LOCKED    │  No more entries accepted
│  (Pending)  │  Wait for settleTime
└──────┬──────┘
       │
       │ settleTime reached
       ▼
┌─────────────┐
│   SETTLED   │  Owner/Keeper calls settleRound()
│ (Determine  │  Closing price compared to opening price
│   Winner)   │  Winner side determined (UP if close >= open)
└──────┬──────┘
       │
       │ Exposure decryption requested
       ▼
┌─────────────┐
│  REVEALED   │  submitExposureTotals() with decryption proof
│  (Claimable)│  Prize pool calculated, winners can claim
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  FINISHED   │  All prizes claimed or refunded
│             │  Next round auto-advances
└─────────────┘
```

---

## 📜 Smart Contract

### Contract Specifications

**Contract Name**: `HeliosParityPool.sol`
**Compiler**: Solidity 0.8.24
**License**: MIT
**Deployment Network**: Ethereum Sepolia Testnet

### Core Data Structures

#### AssetConfig
```solidity
struct AssetConfig {
    bool exists;           // Asset registered
    bool active;           // Currently accepting bets
    address feed;          // Chainlink price feed address
    uint256 entryFee;      // Cost to enter (in wei)
    uint256 feeBps;        // Platform fee (basis points)
    uint256 interval;      // Round duration (seconds)
    uint256 latestRound;   // Current round index
}
```

#### Round
```solidity
struct Round {
    bool initialized;       // Round created
    uint256 startTime;      // Round start timestamp
    uint256 lockTime;       // Last moment to enter
    uint256 settleTime;     // Settlement timestamp
    uint256 entryFee;       // Entry fee for this round
    uint256 prizePool;      // Total collected fees
    uint256 distributablePool; // After platform fee
    uint256 openPrice;      // Starting price
    uint256 closePrice;     // Ending price
    uint8 winningSide;      // 0=DOWN, 1=UP
    bool settled;           // Settlement complete
    bool exposureReady;     // Vote counts decrypted
    bool pushAll;           // Refund scenario
    uint256 winnerCount;    // Number of winners
    euint64 upCountEnc;     // Encrypted UP votes
    euint64 downCountEnc;   // Encrypted DOWN votes
    // ... additional fields
}
```

#### Entry
```solidity
struct Entry {
    bool exists;           // Player entered
    bool claimed;          // Prize/refund claimed
    uint256 stake;         // Amount deposited
    bool decryptable;      // Reveal requested
    bool revealed;         // Choice decrypted
    uint8 revealedChoice;  // 0=DOWN, 1=UP
    bytes32 decryptHandle; // Decryption handle
    euint8 choiceCipher;   // Encrypted choice
}
```

### Key Functions

#### Owner Functions
```solidity
registerAsset(bytes32 assetId, address feed, uint256 entryFee, uint256 feeBps, uint256 interval)
updateAsset(bytes32 assetId, uint256 entryFee, uint256 feeBps, uint256 interval, bool active)
seedFirstRound(bytes32 assetId)
manualAdvance(bytes32 assetId)
settleRound(bytes32 assetId, uint256 roundIndex)
setFeeRecipient(address newRecipient)
```

#### Player Functions
```solidity
enterRound(bytes32 assetId, uint256 roundIndex, externalEuint8 encryptedChoice, bytes proof)
requestEntryReveal(bytes32 assetId, uint256 roundIndex)
claimPrize(bytes32 assetId, uint256 roundIndex, uint8 revealedChoice, bytes proof)
claimRefund(bytes32 assetId, uint256 roundIndex)
```

#### Decryption Functions
```solidity
submitExposureTotals(bytes32 assetId, uint256 roundIndex, uint64 upVotes, uint64 downVotes, bytes proof)
```

#### View Functions
```solidity
assetIds() returns (bytes32[])
getAsset(bytes32 assetId) returns (AssetConfig)
getRound(bytes32 assetId, uint256 roundIndex) returns (RoundView)
getRoundPlayers(bytes32 assetId, uint256 roundIndex) returns (address[])
getPlayerEntry(bytes32 assetId, uint256 roundIndex, address player) returns (bool, bool, uint256)
getPlayerBets(address player, uint256 offset, uint256 count) returns (PlayerBetView[])
hasEntered(bytes32 assetId, uint256 roundIndex, address player) returns (bool)
currentRoundIndex(bytes32 assetId) returns (uint256)
```

### Events

```solidity
event AssetRegistered(bytes32 indexed assetId, address indexed feed, uint256 entryFee, uint256 feeBps, uint256 interval)
event RoundSeeded(bytes32 indexed assetId, uint256 indexed roundIndex, uint256 startTime, uint256 lockTime, uint256 settleTime, uint256 openPrice)
event EntrySubmitted(bytes32 indexed assetId, uint256 indexed roundIndex, address indexed player, uint8 side)
event RoundSettled(bytes32 indexed assetId, uint256 indexed roundIndex, uint256 openPrice, uint256 closePrice, uint8 winningSide)
event ExposureRequested(bytes32 indexed assetId, uint256 indexed roundIndex, bytes32 upHandle, bytes32 downHandle)
event ExposureSubmitted(bytes32 indexed assetId, uint256 indexed roundIndex, uint64 upVotes, uint64 downVotes, uint256 winnerCount)
event PrizeClaimed(bytes32 indexed assetId, uint256 indexed roundIndex, address indexed player, uint256 amount)
event RefundClaimed(bytes32 indexed assetId, uint256 indexed roundIndex, address indexed player, uint256 amount)
```

---

## 🛠 Technology Stack

### Smart Contract Layer

| Technology | Version | Purpose |
|------------|---------|---------|
| **Solidity** | 0.8.24 | Smart contract language |
| **Hardhat** | 2.22.6 | Development framework |
| **@fhevm/solidity** | 0.9.1 | FHE library for encrypted computation |
| **@fhevm/hardhat-plugin** | 0.3.0-1 | FHE development tools |
| **@chainlink/contracts** | 0.8.0 | Price feeds & automation |
| **@openzeppelin/contracts** | 5.0.2 | Security standards (Ownable, ReentrancyGuard) |
| **ethers.js** | 6.13.4 | Ethereum interactions |

### Frontend Layer

| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3.1 | UI framework |
| **Vite** | 5.4.19 | Build tool & dev server |
| **TypeScript** | 5.8.3 | Type safety |
| **Wagmi** | 2.19.4 | React hooks for Ethereum |
| **RainbowKit** | 2.2.9 | Wallet connection UI |
| **TanStack Query** | 5.90.10 | Data fetching & caching |
| **Tailwind CSS** | 3.4.17 | Styling framework |
| **shadcn/ui** | Latest | Component library |
| **Radix UI** | Various | Accessible components |
| **Lucide React** | 0.462.0 | Icon library |
| **react-router-dom** | 6.30.1 | Routing |
| **recharts** | 2.15.4 | Data visualization |

### Development Tools

- **Hardhat Toolbox**: Testing, verification, gas reporting
- **ESLint**: Code linting
- **PostCSS**: CSS processing
- **Autoprefixer**: CSS vendor prefixing

---

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm or bun package manager
- MetaMask or compatible Web3 wallet
- Sepolia testnet ETH (get from faucet)

### Installation

#### 1. Clone the Repository

```bash
git clone <repository-url>
cd HeliosParityPool
```

#### 2. Install Smart Contract Dependencies

```bash
npm install
```

#### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Deployment Private Key (NEVER commit real keys!)
PRIVATE_KEY=0x...

# Network RPC
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com

# Deployed Contract Address (after deployment)
HELIOS_PARITY_POOL_ADDRESS=0x...

# Chainlink Price Feeds (Sepolia)
CHAINLINK_BTC_USD=0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43
CHAINLINK_ETH_USD=0x694AA1769357215DE4FAC081bf1f309aDC325306

# Asset Configuration
BTC_ENTRY_FEE=0.001
ETH_ENTRY_FEE=0.01
BTC_FEE_BPS=300
ETH_FEE_BPS=300
BTC_INTERVAL=3600
ETH_INTERVAL=3600
```

#### 4. Compile Contracts

```bash
npx hardhat compile
```

#### 5. Deploy to Sepolia

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

After deployment, copy the contract address to your `.env` file.

#### 6. Setup Assets

```bash
npx hardhat run scripts/setup-assets.js --network sepolia
```

This will:
- Register BTC and ETH assets
- Seed first rounds with current prices
- Initialize betting infrastructure

#### 7. Install Frontend Dependencies

```bash
cd dapp
npm install
```

#### 8. Configure Frontend Environment

```bash
cd dapp
echo "VITE_CONTRACT_ADDRESS=<your-deployed-contract-address>" > .env
```

#### 9. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## 📦 Deployment

### Vercel Deployment (Frontend)

The frontend is configured for seamless Vercel deployment with FHE-specific headers.

#### Vercel Configuration (`dapp/vercel.json`)

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Cross-Origin-Opener-Policy",
          "value": "same-origin"
        },
        {
          "key": "Cross-Origin-Embedder-Policy",
          "value": "credentialless"
        }
      ]
    }
  ]
}
```

**Why these headers?**
- `Cross-Origin-Opener-Policy: same-origin`: Required for SharedArrayBuffer support
- `Cross-Origin-Embedder-Policy: credentialless`: Enables FHE wasm module isolation
- These headers are essential for fhEVM SDK to function correctly in the browser

#### Deploy to Vercel

```bash
cd dapp
npm run build
npx vercel --prod
```

Or connect your GitHub repository to Vercel for automatic deployments.

### Chainlink Automation Setup

1. Visit [Chainlink Automation](https://automation.chain.link/)
2. Register new Upkeep
3. Target contract: Your deployed `HeliosParityPool` address
4. Gas limit: 500,000
5. Trigger: Custom logic (uses `checkUpkeep`)
6. Fund with LINK tokens

The contract will automatically:
- Monitor round settlement times
- Trigger `performUpkeep` when rounds need advancement
- Settle finished rounds and create new ones

---

## 🎯 Game Flow

### For Players

#### 1. **Connect Wallet**
- Connect MetaMask or compatible wallet via RainbowKit
- Ensure you're on Sepolia testnet
- Get testnet ETH if needed

#### 2. **Choose Asset & Round**
- Navigate to available assets (BTC, ETH)
- View current round details:
  - Opening price
  - Lock time remaining
  - Current prize pool
  - Entry fee

#### 3. **Place Your Bet**
- Select prediction: **UP** or **DOWN**
- The frontend will:
  - Generate encrypted prediction using fhEVM SDK
  - Create cryptographic proof
  - Submit transaction with entry fee

#### 4. **Wait for Settlement**
- After lock time, no more entries accepted
- At settle time, round automatically settles (via Chainlink Automation)
- Closing price is fetched from Chainlink oracle
- Winner determined: `closePrice >= openPrice` = UP wins

#### 5. **Reveal Your Bet**
- If you won, call `requestEntryReveal()`
- This makes your encrypted choice decryptable
- Wait for decryption (handled by relayer or manual submission)

#### 6. **Claim Your Prize**
- Once exposure is revealed (`exposureReady = true`), winners can claim
- Call `claimPrize()` with your decrypted choice and proof
- Receive your share of the prize pool

**Special Cases:**
- **PushAll**: If only one side has participants, round is refunded
- **Refunds**: Call `claimRefund()` to get your entry fee back

### For Administrators

#### 1. **Asset Management**
```bash
# Deploy contract
npx hardhat run scripts/deploy.js --network sepolia

# Register new assets
npx hardhat run scripts/setup-assets.js --network sepolia

# Manual round advancement (if automation is not set up)
npx hardhat run scripts/advance-rounds.js --network sepolia
```

#### 2. **Monitor Operations**
```bash
# Check round status
npx hardhat run scripts/check-round1.js --network sepolia

# Verify seed data
npx hardhat run scripts/check-seed.js --network sepolia

# Check contract owner
npx hardhat run scripts/check-owner.js --network sepolia
```

#### 3. **Maintenance**
- Update asset parameters: `updateAsset()`
- Set fee recipient: `setFeeRecipient()`
- Manually trigger round advancement: `manualAdvance()`

---

## 🔒 Security & Privacy

### FHE Privacy Guarantees

1. **Encrypted Predictions**
   - User choices encrypted as `euint8` (0=DOWN, 1=UP)
   - Only the user can initially view their own choice via `FHE.allow()`

2. **Encrypted Vote Tallies**
   - `upCountEnc` and `downCountEnc` accumulate as `euint64`
   - Addition/subtraction performed homomorphically: `FHE.add()`, `FHE.sub()`
   - No one can see betting distribution until decryption

3. **Post-Settlement Decryption**
   - After settlement, vote totals made decryptable: `FHE.makePubliclyDecryptable()`
   - Decryption handles created: `FHE.toBytes32()`
   - Anyone can submit decryption proofs via `submitExposureTotals()`

4. **Individual Reveal Process**
   - Winners request reveal: `requestEntryReveal()`
   - Creates decryption handle for individual choice
   - Proof verification ensures integrity: `FHE.checkSignatures()`

### Smart Contract Security

- **OpenZeppelin Standards**: Uses `Ownable` and `ReentrancyGuard`
- **Access Control**: Owner-only functions for asset management
- **Reentrancy Protection**: Prize and refund claims protected
- **Input Validation**: Comprehensive require statements and custom errors
- **Fee Safety**: Fee calculations with overflow protection
- **Transfer Safety**: Uses low-level `call` with success checks

### Best Practices

- Store private keys securely (use hardware wallets for production)
- Never commit real private keys to version control
- Always verify contract addresses before interactions
- Test on Sepolia testnet before mainnet deployment
- Monitor Chainlink Automation upkeep balance
- Regular audits recommended for production deployments

---

## 📊 Example Usage

### Player Interaction (Web3.js/Ethers.js)

```javascript
import { createInstance } from 'fhevmjs';
import { ethers } from 'ethers';

// Initialize fhEVM instance
const instance = await createInstance({
  chainId: 11155111, // Sepolia
  publicKey: contractPublicKey
});

// Encrypt prediction: 1 = UP, 0 = DOWN
const prediction = 1; // Predicting UP
const encryptedChoice = instance.encrypt8(prediction);

// Generate proof
const proof = await instance.generateProof(encryptedChoice);

// Submit bet
const tx = await contract.enterRound(
  ethers.encodeBytes32String("BTC_USD"), // assetId
  0, // roundIndex
  encryptedChoice,
  proof,
  { value: ethers.parseEther("0.001") } // entry fee
);

await tx.wait();
console.log("Bet placed successfully!");
```

### Query Round Data

```javascript
// Get current round
const assetId = ethers.encodeBytes32String("BTC_USD");
const roundIndex = await contract.currentRoundIndex(assetId);
const round = await contract.getRound(assetId, roundIndex);

console.log({
  openPrice: round.openPrice.toString(),
  lockTime: new Date(round.lockTime * 1000),
  prizePool: ethers.formatEther(round.prizePool),
  entryFee: ethers.formatEther(round.entryFee),
  totalEntries: round.totalEntries.toString()
});
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🔗 Resources

- [Zama fhEVM Documentation](https://docs.zama.ai/fhevm)
- [Chainlink Price Feeds](https://docs.chain.link/data-feeds/price-feeds)
- [Chainlink Automation](https://docs.chain.link/chainlink-automation)
- [Hardhat Documentation](https://hardhat.org/docs)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)

---

## 📞 Support

For questions or issues:
- Open an issue on GitHub
- Check existing documentation
- Review example scripts in `/scripts` directory

---

<div align="center">

**Built with ❤️ using Zama FHE, Chainlink, and Ethereum**

</div>
