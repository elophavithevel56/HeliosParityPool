import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Zap, TrendingUp, Clock, Shield, Database, Repeat, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

const Documentation = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gradient-from via-gradient-via to-gradient-to">
      <div className="container mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate('/')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>

        <div className="backdrop-blur-sm bg-card/80 rounded-2xl border border-border/50 p-8 space-y-12">
          {/* Hero Section */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold text-foreground">HeliosParityPool Documentation</h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Privacy-Preserving On-Chain Predictions Powered by Zama FHE and Chainlink Infrastructure
            </p>
          </div>

          {/* Project Overview */}
          <section className="space-y-4">
            <h2 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              Project Overview
            </h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-muted-foreground text-lg leading-relaxed">
                HeliosParityPool is a decentralized prediction market protocol that leverages <strong>Zama's Fully Homomorphic Encryption (FHE)</strong>
                to enable privacy-preserving price parity predictions. Users can predict whether cryptocurrency prices (BTC/USD, ETH/USD)
                will end in odd or even digits at specific time intervals, with their choices remaining completely encrypted on-chain until settlement.
              </p>
              <p className="text-muted-foreground text-lg leading-relaxed">
                The protocol integrates <strong>Chainlink Price Feeds</strong> for reliable price data and <strong>Chainlink Automation</strong>
                for autonomous round management, creating a fully decentralized prediction infrastructure with cryptographic privacy guarantees.
              </p>
            </div>
          </section>

          {/* Demo Video Section */}
          <section className="space-y-4">
            <h2 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Video className="h-8 w-8 text-primary" />
              Demo Video
            </h2>
            <Card className="bg-muted/20 border-border/50">
              <CardContent className="pt-6">
                <div className="aspect-video bg-muted/40 rounded-lg overflow-hidden">
                  <video
                    controls
                    className="w-full h-full object-contain"
                    poster="/Logo.png"
                  >
                    <source src="/Vedio.mp4" type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                </div>
                <p className="text-sm text-muted-foreground text-center mt-4">
                  Watch a comprehensive walkthrough of the HeliosParityPool platform, including making predictions,
                  understanding FHE encryption, and claiming rewards.
                </p>
              </CardContent>
            </Card>
          </section>

          {/* Core Architecture */}
          <section className="space-y-6">
            <h2 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Database className="h-8 w-8 text-primary" />
              Core Architecture
            </h2>

            <Card className="bg-muted/20 border-border/50">
              <CardHeader>
                <CardTitle className="text-xl">System Components</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Smart Contract Layer */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    1. Smart Contract Layer (HeliosParityPool.sol)
                  </h3>
                  <div className="pl-4 space-y-2 text-muted-foreground">
                    <p><strong className="text-foreground">Asset Management:</strong> Supports multiple price feeds (BTC/USD, ETH/USD) with configurable parameters including entry fees, round duration, and settlement windows.</p>
                    <p><strong className="text-foreground">Round Lifecycle:</strong> Each asset operates independent prediction rounds with distinct phases:</p>
                    <ul className="list-disc list-inside pl-4 space-y-1">
                      <li><strong>Entry Phase:</strong> Users can place encrypted predictions until lock time</li>
                      <li><strong>Lock Period:</strong> No new entries; waiting for settlement</li>
                      <li><strong>Settlement:</strong> Chainlink Automation triggers price capture and winner calculation</li>
                      <li><strong>Claim Phase:</strong> Winners decrypt their choice off-chain and submit ZK proofs to claim rewards</li>
                    </ul>
                    <p><strong className="text-foreground">FHE Integration:</strong> Utilizes Zama fhEVM's euint8 encrypted integers for storing user predictions, ensuring choices remain private until voluntary disclosure.</p>
                  </div>
                </div>

                {/* Chainlink Oracle Layer */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    2. Chainlink Oracle Integration
                  </h3>
                  <div className="pl-4 space-y-2 text-muted-foreground">
                    <p><strong className="text-foreground">Price Feeds:</strong> Real-time price data from decentralized Chainlink oracles:</p>
                    <ul className="list-disc list-inside pl-4 space-y-1">
                      <li>BTC/USD: 0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43</li>
                      <li>ETH/USD: 0x694AA1769357215DE4FAC081bf1f309aDC325306</li>
                    </ul>
                    <p className="text-sm italic">Deployed on Sepolia testnet with 8 decimal precision</p>
                    <p><strong className="text-foreground">Automation Network:</strong> Chainlink Keepers monitor contract state and automatically execute:</p>
                    <ul className="list-disc list-inside pl-4 space-y-1">
                      <li><strong>Round Settlement:</strong> Captures close price when lock time expires</li>
                      <li><strong>New Round Creation:</strong> Initializes next round immediately after settlement</li>
                      <li><strong>Exposure Processing:</strong> Publishes encrypted vote distributions for claim verification</li>
                    </ul>
                  </div>
                </div>

                {/* FHE Encryption Layer */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <Lock className="h-5 w-5" />
                    3. Zama FHE Encryption Layer
                  </h3>
                  <div className="pl-4 space-y-2 text-muted-foreground">
                    <p><strong className="text-foreground">Client-Side Encryption:</strong> User predictions (0=Down, 1=Up) are encrypted in the browser using Zama's fhevmjs SDK before transmission.</p>
                    <p><strong className="text-foreground">On-Chain Storage:</strong> Encrypted values stored as euint8 type, supporting homomorphic operations without decryption.</p>
                    <p><strong className="text-foreground">Privacy Model:</strong></p>
                    <ul className="list-disc list-inside pl-4 space-y-1">
                      <li>Contract cannot see individual predictions</li>
                      <li>Only encrypted aggregates (total UP vs DOWN counts) are computed</li>
                      <li>Winners must prove their encrypted choice matches winning side using ZK proofs</li>
                      <li>Proofs generated via fhEVM's decryption gateway and relayer infrastructure</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Round Lifecycle */}
          <section className="space-y-6">
            <h2 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Repeat className="h-8 w-8 text-primary" />
              Round Lifecycle
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-blue-400" />
                    Phase 1: Entry Window
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p><strong className="text-foreground">Duration:</strong> 1 hour from round start</p>
                  <p><strong className="text-foreground">Actions:</strong></p>
                  <ul className="list-disc list-inside pl-4 space-y-1">
                    <li>Users view current open price from oracle</li>
                    <li>Submit encrypted predictions (UP/DOWN)</li>
                    <li>Pay entry fee (e.g., 0.001 ETH for BTC)</li>
                    <li>Contract records encrypted choice on-chain</li>
                  </ul>
                  <p><strong className="text-foreground">Contract State:</strong> round.lockTime &gt; block.timestamp</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/10 border-yellow-500/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-yellow-400" />
                    Phase 2: Lock Period
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p><strong className="text-foreground">Trigger:</strong> Countdown reaches 00:00</p>
                  <p><strong className="text-foreground">Actions:</strong></p>
                  <ul className="list-disc list-inside pl-4 space-y-1">
                    <li>No new entries accepted</li>
                    <li>Chainlink Automation calls performUpkeep()</li>
                    <li>Contract fetches close price from oracle</li>
                    <li>Determines winning side based on parity</li>
                  </ul>
                  <p><strong className="text-foreground">Settlement Logic:</strong></p>
                  <p className="text-xs font-mono bg-muted/40 p-2 rounded">
                    winningSide = (closePrice % 10) % 2
                    <br />
                    // 0 = Even (DOWN), 1 = Odd (UP)
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-purple-400" />
                    Phase 3: Exposure Ready
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p><strong className="text-foreground">Process:</strong> FHE Gateway Exposure</p>
                  <p><strong className="text-foreground">Actions:</strong></p>
                  <ul className="list-disc list-inside pl-4 space-y-1">
                    <li>Admin calls exposeRoundDistribution()</li>
                    <li>Contract requests decryption of vote counts</li>
                    <li>FHE gateway publishes: totalUP, totalDOWN</li>
                    <li>Winner count calculated based on winning side</li>
                  </ul>
                  <p><strong className="text-foreground">Prize Pool Distribution:</strong></p>
                  <p className="text-xs font-mono bg-muted/40 p-2 rounded">
                    prizePerWinner = prizePool / winnerCount
                    <br />
                    distributablePool = calculated amount
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-400" />
                    Phase 4: Claim Rewards
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p><strong className="text-foreground">Winner Actions:</strong></p>
                  <ul className="list-disc list-inside pl-4 space-y-1">
                    <li>Use fhevmjs SDK to decrypt their vote locally</li>
                    <li>Generate ZK proof of correct decryption</li>
                    <li>Submit proof + revealed choice to contract</li>
                    <li>Contract verifies proof against stored ciphertext</li>
                    <li>If valid and matches winning side, transfer prize</li>
                  </ul>
                  <p><strong className="text-foreground">Security Guarantees:</strong></p>
                  <ul className="list-disc list-inside pl-4 space-y-1">
                    <li>Cannot claim without valid decryption proof</li>
                    <li>Cannot claim if choice doesn't match winner</li>
                    <li>Prevents double-claiming via claimed flag</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Chainlink Automation Details */}
          <section className="space-y-6">
            <h2 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Zap className="h-8 w-8 text-primary" />
              Chainlink Automation Mechanism
            </h2>

            <Card className="bg-muted/20 border-border/50">
              <CardHeader>
                <CardTitle>Autonomous Round Management</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground">checkUpkeep() - Monitoring</h3>
                  <div className="bg-muted/40 p-4 rounded-lg text-sm text-muted-foreground">
                    <p className="mb-2">Called off-chain by Chainlink nodes every block to check if any rounds need settlement.</p>
                    <p>The function iterates through all registered assets and returns true if any round has reached its lock time but hasn't been settled yet.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground">performUpkeep() - Execution</h3>
                  <div className="bg-muted/40 p-4 rounded-lg text-sm text-muted-foreground space-y-2">
                    <p><strong className="text-foreground">Step 1:</strong> Fetch close price from Chainlink oracle</p>
                    <p><strong className="text-foreground">Step 2:</strong> Calculate winner based on parity (closePrice % 10) % 2</p>
                    <p><strong className="text-foreground">Step 3:</strong> Mark round as settled with final parameters</p>
                    <p><strong className="text-foreground">Step 4:</strong> Initialize next round automatically</p>
                  </div>
                </div>

                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-blue-400">Gas Efficiency:</strong> Automation only triggers when necessary,
                    avoiding wasteful polling. The contract batches multiple asset settlements in a single upkeep if timing aligns.
                  </p>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* FHE Privacy Mechanics */}
          <section className="space-y-6">
            <h2 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              FHE Privacy Mechanics
            </h2>

            <Card className="bg-muted/20 border-border/50">
              <CardHeader>
                <CardTitle>End-to-End Encryption Flow</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground">1. Client-Side Encryption</h3>
                  <div className="bg-muted/40 p-4 rounded-lg space-y-2 text-sm text-muted-foreground">
                    <p>User predictions are encrypted in the browser using fhevmjs SDK:</p>
                    <ul className="list-disc list-inside pl-4 space-y-1">
                      <li>User selects UP (1) or DOWN (0)</li>
                      <li>fhevmjs.encrypt8() creates encrypted ciphertext</li>
                      <li>Encrypted value sent to smart contract</li>
                      <li>Contract stores it as euint8 type</li>
                    </ul>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground">2. Homomorphic Aggregation</h3>
                  <div className="bg-muted/40 p-4 rounded-lg space-y-2 text-sm text-muted-foreground">
                    <p>Computing totals without decryption:</p>
                    <ul className="list-disc list-inside pl-4 space-y-1">
                      <li>Contract performs homomorphic comparisons on encrypted values</li>
                      <li>Counts total UP and total DOWN votes (still encrypted)</li>
                      <li>Requests FHE gateway to decrypt only the aggregates</li>
                      <li>Individual votes remain private throughout</li>
                    </ul>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground">3. Zero-Knowledge Claim Verification</h3>
                  <div className="bg-muted/40 p-4 rounded-lg space-y-2 text-sm text-muted-foreground">
                    <p>Winners prove their prediction without revealing it to others:</p>
                    <ul className="list-disc list-inside pl-4 space-y-1">
                      <li>User decrypts their own vote locally</li>
                      <li>Generates ZK proof of correct decryption</li>
                      <li>Submits proof + revealed choice to contract</li>
                      <li>Contract verifies proof matches stored ciphertext</li>
                      <li>If valid and winning, transfers prize</li>
                    </ul>
                  </div>
                </div>

                <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <p className="text-sm">
                    <strong className="text-purple-400">Privacy Guarantee:</strong>
                    <span className="text-muted-foreground ml-2">
                      At no point does the contract, admin, or any third party learn individual predictions.
                      Only the user who encrypted a value can decrypt it. The contract only learns aggregate
                      statistics (total UP/DOWN counts) after explicitly requesting decryption through the FHE gateway.
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Technical Specifications */}
          <section className="space-y-6">
            <h2 className="text-3xl font-bold text-foreground">Technical Specifications</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg">Contract Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Network:</span>
                    <span className="font-mono text-foreground">Sepolia Testnet</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Contract Address:</span>
                    <span className="font-mono text-xs text-foreground break-all">0xBf47...Dc2c</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Compiler:</span>
                    <span className="font-mono text-foreground">Solidity ^0.8.24</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">FHE Version:</span>
                    <span className="font-mono text-foreground">Zama fhEVM v0.5.x</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg">Oracle Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">BTC/USD Feed:</span>
                    <span className="font-mono text-xs text-foreground break-all">0x1b44...Ee43</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ETH/USD Feed:</span>
                    <span className="font-mono text-xs text-foreground break-all">0x694A...5306</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Decimals:</span>
                    <span className="font-mono text-foreground">8</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Update Frequency:</span>
                    <span className="text-foreground">~1 minute</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg">Round Parameters</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Entry Duration:</span>
                    <span className="text-foreground">1 hour</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">BTC Entry Fee:</span>
                    <span className="font-mono text-foreground">0.001 ETH</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ETH Entry Fee:</span>
                    <span className="font-mono text-foreground">0.01 ETH</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Settlement Delay:</span>
                    <span className="text-foreground">At lock time</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg">Frontend Stack</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Framework:</span>
                    <span className="text-foreground">React 18 + TypeScript</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Build Tool:</span>
                    <span className="text-foreground">Vite</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Web3 Library:</span>
                    <span className="text-foreground">Wagmi + Viem</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Wallet UI:</span>
                    <span className="text-foreground">RainbowKit</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Security Considerations */}
          <section className="space-y-4">
            <h2 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              Security Considerations
            </h2>

            <Card className="bg-muted/20 border-border/50">
              <CardContent className="pt-6 space-y-4">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-foreground">Cryptographic Guarantees</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground pl-4">
                    <li>User predictions remain encrypted under FHE throughout round lifecycle</li>
                    <li>Zero-knowledge proofs prevent false claim attempts</li>
                    <li>Homomorphic operations ensure aggregate computation without revealing individual votes</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-foreground">Smart Contract Security</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground pl-4">
                    <li>Reentrancy guards on all external calls and fund transfers</li>
                    <li>Access control via OpenZeppelin's Ownable for admin functions</li>
                    <li>Claimed flag prevents double-withdrawal attacks</li>
                    <li>Round state machine prevents entry after lock time</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-foreground">Oracle Reliability</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground pl-4">
                    <li>Chainlink Price Feeds provide decentralized, tamper-proof price data</li>
                    <li>Multiple node operators ensure high availability</li>
                    <li>Price staleness checks prevent outdated data usage</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-foreground">Known Limitations</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground pl-4">
                    <li>FHE operations have higher gas costs than plaintext equivalents</li>
                    <li>Decryption gateway introduces trust assumption in threshold network</li>
                    <li>Winners must actively claim rewards (no automatic distribution)</li>
                    <li>Push scenarios (tie/no entries) require manual refund claims</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Future Enhancements */}
          <section className="space-y-4">
            <h2 className="text-3xl font-bold text-foreground">Future Enhancements</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-base">Multi-Asset Expansion</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Support additional cryptocurrency pairs, forex, and commodity price feeds for diverse prediction markets.
                </CardContent>
              </Card>

              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-base">Dynamic Round Intervals</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Allow configurable round durations (15min, 30min, 4hr) to accommodate different trading strategies.
                </CardContent>
              </Card>

              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-base">Automated Claim Processing</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Integrate relayer infrastructure to automatically decrypt and claim rewards on behalf of winners.
                </CardContent>
              </Card>

              <Card className="bg-muted/20 border-border/50">
                <CardHeader>
                  <CardTitle className="text-base">Layer 2 Deployment</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Migrate to Optimism/Arbitrum with FHE support for lower transaction costs and faster confirmations.
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Call to Action */}
          <section className="text-center space-y-4 pt-8 border-t border-border/50">
            <h2 className="text-2xl font-bold text-foreground">Ready to Start Predicting?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Connect your wallet and experience the first privacy-preserving prediction market powered by
              fully homomorphic encryption and decentralized oracle infrastructure.
            </p>
            <Button size="lg" onClick={() => navigate('/')}>
              Go to Dashboard
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Documentation;
