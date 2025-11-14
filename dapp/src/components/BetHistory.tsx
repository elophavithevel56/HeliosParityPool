import { useState, useMemo } from "react";
import { useAccount } from "wagmi";
import { hexToString, formatEther } from "viem";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import {
  usePlayerBetHistory,
  usePlayerBetCount,
  useClaimRefund,
  useClaimPrize,
  type PlayerBet,
} from "@/hooks/useHeliosParityPool";
import { SUPPORTED_ASSETS } from "@/config/assets";
import { IS_CONTRACT_CONFIGURED } from "@/config/contracts";

const DEFAULT_PAGE_SIZE = 20n;

const decodeAssetId = (hex: `0x${string}`) => {
  try {
    return hexToString(hex, { size: 32 }).replace(/\0+$/, "") || hex;
  } catch {
    return hex;
  }
};

const formatWinningSide = (bet: PlayerBet) => {
  if (!bet.settled) return "Pending";
  if (bet.pushAll) return "Push";
  return bet.winningSide === 1 ? "Up" : "Down";
};

const getAssetLabel = (assetId: string) => {
  const asset = SUPPORTED_ASSETS.find((a) => a.assetId === assetId);
  return asset ? `${asset.symbol} (${asset.name})` : assetId;
};

const getStatusLabel = (bet: PlayerBet) => {
  // Check if round is settled
  if (bet.settled) {
    if (bet.pushAll) return bet.claimed ? "Refunded" : "Refund available";
    if (!bet.exposureReady) return "Awaiting exposure";
    return bet.claimed ? "Prize claimed" : "Claimable";
  }

  // Round not settled yet - check if it's locked (past lock time)
  const now = Math.floor(Date.now() / 1000);
  if (bet.lockTime && Number(bet.lockTime) <= now) {
    return "Locked"; // Round has ended but not settled yet
  }

  return "Open"; // Round is still accepting entries
};

type ClaimDialogState = {
  open: boolean;
  key?: string;
  bet?: PlayerBet;
};

export const BetHistorySection = () => {
  const { address } = useAccount();
  const { toast } = useToast();

  const { data: totalCount } = usePlayerBetCount();
  const {
    bets,
    isLoading: historyLoading,
    refetch: refetchHistory,
  } = usePlayerBetHistory(0n, DEFAULT_PAGE_SIZE);

  const { claimRefund, isLoading: refunding } = useClaimRefund();
  const { claimPrize, isLoading: claimingPrize } = useClaimPrize();

  const [claimDialog, setClaimDialog] = useState<ClaimDialogState>({ open: false });
  const [revealedChoice, setRevealedChoice] = useState<"0" | "1">("0");
  const [proof, setProof] = useState("");

  const betList = useMemo(() => bets ?? [], [bets]);
  const total = Number(totalCount ?? 0n);

  // Debug logging
  console.log('[BetHistory] Debug:', {
    address,
    totalCount: totalCount?.toString(),
    total,
    betsLength: bets?.length,
    bets,
    historyLoading,
  });

  const handleRefund = async (bet: PlayerBet) => {
    const assetCode = decodeAssetId(bet.assetId);
    if (!assetCode || assetCode.startsWith("0x")) {
      toast({
        title: "Unsupported asset id",
        description: "Unable to decode asset identifier for this bet.",
        variant: "destructive",
      });
      return;
    }
    try {
      await claimRefund(assetCode, bet.roundIndex);
      toast({ title: "Refund claimed" });
      refetchHistory?.();
    } catch (error: any) {
      toast({
        title: "Refund failed",
        description: error?.shortMessage ?? error?.message ?? "Transaction reverted",
        variant: "destructive",
      });
    }
  };

  const handlePrizeSubmit = async () => {
    const bet = claimDialog.bet;
    if (!bet) return;
    const assetCode = decodeAssetId(bet.assetId);
    if (!assetCode || assetCode.startsWith("0x")) {
      toast({
        title: "Unsupported asset id",
        description: "Unable to decode asset identifier for this bet.",
        variant: "destructive",
      });
      return;
    }
    const normalizedProof = (proof.startsWith("0x") ? proof : `0x${proof}`) as `0x${string}`;

    try {
      await claimPrize({
        assetId: assetCode,
        roundIndex: bet.roundIndex,
        revealedChoice: Number(revealedChoice) as 0 | 1,
        proof: normalizedProof,
      });
      toast({ title: "Prize claimed" });
      setClaimDialog({ open: false });
      setProof("");
      refetchHistory?.();
    } catch (error: any) {
      toast({
        title: "Claim failed",
        description: error?.shortMessage ?? error?.message ?? "Transaction reverted",
        variant: "destructive",
      });
    }
  };

  if (!IS_CONTRACT_CONFIGURED) {
    return null;
  }

  return (
    <section className="pb-20 px-4">
      <div className="container mx-auto">
        <Card className="backdrop-blur-sm bg-card/80 border border-border/50">
          <CardHeader>
            <CardTitle>Your Betting History {total > 0 ? `(${total})` : ""}</CardTitle>
          </CardHeader>
          <CardContent>
            {!address && (
              <p className="text-muted-foreground text-sm">Connect your wallet to see your bets.</p>
            )}
            {address && (
              <>
                {historyLoading && <p className="text-muted-foreground text-sm">Loading history...</p>}
                {!historyLoading && betList.length === 0 && (
                  <p className="text-muted-foreground text-sm">No bets recorded yet.</p>
                )}
                {betList.length > 0 && (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Asset</TableHead>
                          <TableHead>Round</TableHead>
                          <TableHead>Stake</TableHead>
                          <TableHead>Result</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                                {betList.map((bet, idx) => {
                                  const assetId = decodeAssetId(bet.assetId);
                                  const assetLabel = getAssetLabel(assetId);
                                  const isRefundable = bet.settled && bet.pushAll && !bet.claimed;
                                  const isPrizeClaimable =
                                    bet.settled && !bet.pushAll && bet.exposureReady && !bet.claimed;
                                  const rowKey = `${bet.assetId}-${bet.roundIndex}`;
                                  return (
                                    <TableRow key={`${bet.assetId}-${bet.roundIndex}-${idx}`}>
                                      <TableCell className="font-medium">{assetLabel}</TableCell>
                                      <TableCell>#{bet.roundIndex.toString()}</TableCell>
                                      <TableCell>{formatEther(bet.stake)} ETH</TableCell>
                                      <TableCell>{formatWinningSide(bet)}</TableCell>
                                      <TableCell>{getStatusLabel(bet)}</TableCell>
                              <TableCell className="text-right space-x-2">
                                {isRefundable && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleRefund(bet)}
                                    disabled={refunding}
                                  >
                                    Refund
                                  </Button>
                                )}
                                {isPrizeClaimable && (
                                  <Dialog
                                    open={claimDialog.open && claimDialog.key === rowKey}
                                    onOpenChange={(open) => {
                                      if (open) {
                                        setClaimDialog({ open: true, key: rowKey, bet });
                                        setRevealedChoice("0");
                                        setProof("");
                                      } else {
                                        setClaimDialog({ open: false });
                                      }
                                    }}
                                  >
                                    <DialogTrigger asChild>
                                      <Button size="sm" variant="secondary">
                                        Claim
                                      </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                      <DialogHeader>
                                        <DialogTitle>Submit Reveal Proof</DialogTitle>
                                        <DialogDescription>
                                          Decrypt your encrypted vote using the relayer SDK and paste the
                                          resulting choice + proof to claim rewards.
                                        </DialogDescription>
                                      </DialogHeader>
                                      <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                          <label className="text-sm font-medium text-foreground">
                                            Revealed Choice (0 = Down, 1 = Up)
                                          </label>
                                          <Input
                                            value={revealedChoice}
                                            onChange={(e) =>
                                              setRevealedChoice(
                                                e.target.value === "1" ? "1" : "0",
                                              )
                                            }
                                          />
                                        </div>
                                        <div className="space-y-2">
                                          <label className="text-sm font-medium text-foreground">
                                            Proof (hex)
                                          </label>
                                          <Input
                                            value={proof}
                                            onChange={(e) => setProof(e.target.value)}
                                            placeholder="0x..."
                                          />
                                        </div>
                                      </div>
                                      <DialogFooter>
                                        <Button
                                          onClick={handlePrizeSubmit}
                                          disabled={claimingPrize || proof.trim().length === 0}
                                        >
                                          Submit
                                        </Button>
                                      </DialogFooter>
                                    </DialogContent>
                                  </Dialog>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
};
