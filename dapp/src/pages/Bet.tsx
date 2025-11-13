import { useParams, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAccount } from 'wagmi';
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Clock, TrendingUp, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useChainlinkPrice } from '@/hooks/useChainlinkPrice';
import { encryptDirection } from '@/lib/fhe';
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { HELIOS_PARITY_POOL_ADDRESS, HELIOS_PARITY_POOL_ABI } from '@/config/contracts';
import { toast } from 'sonner';

const cryptoAssets: Record<string, {
  name: string;
  logo: string;
  sparkline: string;
  color: string;
}> = {
  BTC: {
    name: 'Bitcoin',
    logo: 'https://assets.coingecko.com/coins/images/1/standard/bitcoin.png?1696501400',
    sparkline: 'https://www.coingecko.com/coins/1/sparkline.svg',
    color: '#F7931A'
  },
  ETH: {
    name: 'Ethereum',
    logo: 'https://assets.coingecko.com/coins/images/279/standard/ethereum.png?1696501628',
    sparkline: 'https://www.coingecko.com/coins/279/sparkline.svg',
    color: '#627EEA'
  },
};

const Bet = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const { address, isConnected } = useAccount();
  const [selectedDirection, setSelectedDirection] = useState<0 | 1 | null>(null);
  const [isPlacingBet, setIsPlacingBet] = useState(false);

  const asset = symbol ? cryptoAssets[symbol] : null;
  const { price, priceChange } = useChainlinkPrice(symbol || 'BTC');

  const { writeContract, data: hash } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  if (!asset || !symbol) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gradient-from via-gradient-via to-gradient-to flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Asset not found</h1>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </div>
    );
  }

  const handlePlaceBet = async () => {
    if (!isConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (selectedDirection === null) {
      toast.error('Please select a direction (UP or DOWN)');
      return;
    }

    if (!address) return;

    try {
      setIsPlacingBet(true);
      toast.loading('Encrypting your prediction...', { id: 'encrypt' });

      // Encrypt the direction
      const { encryptedData, proof } = await encryptDirection(selectedDirection, address);

      toast.dismiss('encrypt');
      toast.loading('Submitting transaction...', { id: 'submit' });

      // Create assetId (keccak256 of symbol)
      const assetId = `0x${Buffer.from(symbol).toString('hex').padEnd(64, '0')}`;
      const roundIndex = 0; // Current round index - should be fetched from contract in production
      const entryFee = '1000000000000000'; // 0.001 ETH - should be fetched from contract

      writeContract({
        address: HELIOS_PARITY_POOL_ADDRESS,
        abi: HELIOS_PARITY_POOL_ABI,
        functionName: 'enterRound',
        args: [assetId, roundIndex, encryptedData, proof],
        value: BigInt(entryFee),
      });

      toast.dismiss('submit');
    } catch (error: any) {
      console.error('Failed to place bet:', error);
      toast.error(error.message || 'Failed to place bet');
      setIsPlacingBet(false);
    }
  };

  // Monitor transaction success
  if (isSuccess && hash) {
    toast.success('Bet placed successfully!', {
      description: `View on Etherscan: https://sepolia.etherscan.io/tx/${hash}`,
    });
    setIsPlacingBet(false);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gradient-from via-gradient-via to-gradient-to">
      {/* Header */}
      <div className="container mx-auto px-4 py-6">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>

        {/* Asset Info Card */}
        <div className="backdrop-blur-sm bg-card/80 rounded-2xl border border-border/50 p-8 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl flex items-center justify-center bg-white/90 p-3">
                <img src={asset.logo} alt={symbol} className="w-full h-full object-contain" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">{symbol}</h1>
                <p className="text-lg text-muted-foreground">{asset.name}</p>
              </div>
            </div>
            <img src={asset.sparkline} alt={`${symbol} chart`} className="h-16 w-32 opacity-70" />
          </div>

          {/* Current Price */}
          <div className="mb-6">
            <p className="text-sm text-muted-foreground mb-2">Current Price</p>
            <div className={cn(
              "text-5xl font-bold transition-colors duration-300",
              priceChange === "up" && "text-green-500",
              priceChange === "down" && "text-red-500",
              priceChange === "neutral" && "text-foreground"
            )}>
              {price ? `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'Loading...'}
            </div>
          </div>

          {/* Round Info */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="backdrop-blur-sm bg-muted/30 rounded-lg p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Clock className="h-4 w-4" />
                <span className="text-sm">Time Left</span>
              </div>
              <p className="text-xl font-bold text-foreground">45:32</p>
            </div>
            <div className="backdrop-blur-sm bg-muted/30 rounded-lg p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <TrendingUp className="h-4 w-4" />
                <span className="text-sm">Prize Pool</span>
              </div>
              <p className="text-xl font-bold text-foreground">2.5 ETH</p>
            </div>
            <div className="backdrop-blur-sm bg-muted/30 rounded-lg p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Users className="h-4 w-4" />
                <span className="text-sm">Participants</span>
              </div>
              <p className="text-xl font-bold text-foreground">42</p>
            </div>
          </div>

          {/* Prediction Section */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground">Make Your Prediction</h2>
            <p className="text-muted-foreground">
              Will {symbol} price go UP or DOWN in the next hour?
            </p>

            <div className="grid grid-cols-2 gap-4 mt-6">
              <Button
                onClick={() => setSelectedDirection(1)}
                variant={selectedDirection === 1 ? 'default' : 'outline'}
                className={cn(
                  "h-20 text-lg font-semibold transition-all",
                  selectedDirection === 1
                    ? "bg-success hover:bg-success/90 text-success-foreground border-success"
                    : "border-success/30 text-success hover:bg-success/10"
                )}
              >
                <ArrowUpRight className="h-6 w-6 mr-2" />
                UP
              </Button>

              <Button
                onClick={() => setSelectedDirection(0)}
                variant={selectedDirection === 0 ? 'default' : 'outline'}
                className={cn(
                  "h-20 text-lg font-semibold transition-all",
                  selectedDirection === 0
                    ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground border-destructive"
                    : "border-destructive/30 text-destructive hover:bg-destructive/10"
                )}
              >
                <ArrowDownRight className="h-6 w-6 mr-2" />
                DOWN
              </Button>
            </div>

            <Button
              onClick={handlePlaceBet}
              disabled={selectedDirection === null || isPlacingBet || isConfirming || !isConnected}
              className="w-full h-14 text-lg font-semibold mt-6"
            >
              {isPlacingBet || isConfirming ? 'Placing Bet...' : isConnected ? 'Place Bet (0.001 ETH)' : 'Connect Wallet'}
            </Button>

            {selectedDirection !== null && (
              <div className="mt-4 p-4 rounded-lg bg-muted/30 border border-border/30">
                <p className="text-sm text-muted-foreground text-center">
                  Your prediction: <span className="font-semibold text-foreground">
                    {selectedDirection === 1 ? 'UP ↗' : 'DOWN ↘'}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Bet;
