import { useNavigate } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { ArrowLeft, Trophy, Clock, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatEther, hexToString } from 'viem';
import { usePlayerBetHistory, usePlayerBetCount, type PlayerBet } from '@/hooks/useHeliosParityPool';
import { SUPPORTED_ASSETS } from '@/config/assets';

const decodeAssetId = (hex: `0x${string}`) => {
  try {
    return hexToString(hex, { size: 32 }).replace(/\0+$/, '') || hex;
  } catch {
    return hex;
  }
};

const getAssetInfo = (assetId: `0x${string}`) => {
  const decoded = decodeAssetId(assetId);
  const asset = SUPPORTED_ASSETS.find((a) => a.assetId === decoded);
  return asset || { symbol: decoded, name: decoded };
};

const getBetStatus = (bet: PlayerBet): 'won' | 'lost' | 'active' | 'refund' | 'locked' => {
  // Check if round is settled
  if (bet.settled) {
    if (bet.pushAll) return 'refund';
    // Note: We can't determine if user won without decrypting their choice
    return bet.exposureReady && !bet.claimed ? 'won' : 'lost';
  }

  // Round not settled yet - check if it's locked
  const now = Math.floor(Date.now() / 1000);
  if (bet.lockTime && Number(bet.lockTime) <= now) {
    return 'locked'; // Round has ended but not settled yet
  }

  return 'active'; // Round is still accepting entries
};

const MyBets = () => {
  const navigate = useNavigate();
  const { isConnected } = useAccount();

  const { data: totalCount } = usePlayerBetCount();
  const { bets, isLoading } = usePlayerBetHistory(0n, 20n);

  const betList = bets ?? [];
  const wonBets = betList.filter(b => getBetStatus(b) === 'won');
  const lostBets = betList.filter(b => getBetStatus(b) === 'lost');

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gradient-from via-gradient-via to-gradient-to flex items-center justify-center">
        <div className="text-center backdrop-blur-sm bg-card/80 rounded-2xl border border-border/50 p-12">
          <h1 className="text-2xl font-bold text-foreground mb-4">Connect Your Wallet</h1>
          <p className="text-muted-foreground mb-6">
            Please connect your wallet to view your betting history
          </p>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gradient-from via-gradient-via to-gradient-to">
      <div className="container mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate('/')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>

        <div className="backdrop-blur-sm bg-card/80 rounded-2xl border border-border/50 p-8">
          <h1 className="text-3xl font-bold text-foreground mb-6">My Betting History</h1>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="backdrop-blur-sm bg-muted/30 rounded-lg p-6">
              <p className="text-sm text-muted-foreground mb-2">Total Bets</p>
              <p className="text-3xl font-bold text-foreground">{Number(totalCount ?? 0n)}</p>
            </div>
            <div className="backdrop-blur-sm bg-success/10 rounded-lg p-6">
              <p className="text-sm text-muted-foreground mb-2">Won/Claimable</p>
              <p className="text-3xl font-bold text-success">{wonBets.length}</p>
            </div>
            <div className="backdrop-blur-sm bg-destructive/10 rounded-lg p-6">
              <p className="text-sm text-muted-foreground mb-2">Lost</p>
              <p className="text-3xl font-bold text-destructive">{lostBets.length}</p>
            </div>
          </div>

          {/* Bets List */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-foreground mb-4">Recent Bets</h2>

            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Loading your bets...</p>
              </div>
            ) : betList.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No bets yet</p>
                <Button onClick={() => navigate('/')} className="mt-4">
                  Start Betting
                </Button>
              </div>
            ) : (
              betList.map((bet, index) => {
                const asset = getAssetInfo(bet.assetId);
                const status = getBetStatus(bet);

                return (
                  <div
                    key={index}
                    className="backdrop-blur-sm bg-muted/20 rounded-lg p-6 border border-border/30 hover:border-border/50 transition-all"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center",
                          status === 'won' && "bg-success/20",
                          status === 'lost' && "bg-destructive/20",
                          (status === 'refund' || status === 'active' || status === 'locked') && "bg-muted/40"
                        )}>
                          {status === 'won' && <Trophy className="h-6 w-6 text-success" />}
                          {status === 'lost' && <TrendingDown className="h-6 w-6 text-destructive" />}
                          {(status === 'active' || status === 'refund' || status === 'locked') && <Clock className="h-6 w-6 text-muted-foreground" />}
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-foreground">
                            {asset.symbol} - {asset.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Round #{bet.roundIndex.toString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold mb-2 bg-muted/40 text-muted-foreground">
                          Encrypted
                        </div>
                        <p className="text-lg font-bold text-foreground">{formatEther(bet.stake)} ETH</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-border/30">
                      <div className="flex gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Status</p>
                          <p className={cn(
                            "text-sm font-semibold capitalize",
                            status === 'won' && "text-success",
                            status === 'lost' && "text-destructive",
                            (status === 'refund' || status === 'active' || status === 'locked') && "text-muted-foreground"
                          )}>
                            {status === 'active' ? 'Open' : status === 'locked' ? 'Locked' : status === 'refund' ? 'Refundable' : status}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Result</p>
                          <p className="text-sm font-semibold text-foreground">
                            {bet.settled
                              ? bet.pushAll
                                ? 'Push'
                                : bet.winningSide === 1 ? 'UP ↗' : 'DOWN ↘'
                              : 'Pending'}
                          </p>
                        </div>
                      </div>

                      {bet.claimed && (
                        <div className="text-sm text-success font-semibold">
                          ✓ Claimed
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyBets;
