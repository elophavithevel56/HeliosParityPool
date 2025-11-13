import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ArrowDownRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useChainlinkPrice } from "@/hooks/useChainlinkPrice";
import { type SupportedAsset } from "@/config/assets";
import { useCurrentRound, useEnterRound, useHasEntered } from "@/hooks/useHeliosParityPool";
import { formatEther } from "viem";
import { toast } from "@/components/ui/use-toast";
import { useWaitForTransactionReceipt } from "wagmi";

interface PredictionCardProps {
  asset: SupportedAsset;
}

const BLOCK_EXPLORER_URL = "https://sepolia.etherscan.io";

const PredictionCard = ({ asset }: PredictionCardProps) => {
  const [prediction, setPrediction] = useState<"up" | "down" | null>(null);
  const { price, isLoading, priceChange } = useChainlinkPrice(asset.symbol);
  const {
    round,
    roundIndex,
    isLoading: isRoundLoading,
    isRegistered,
    refetch,
  } = useCurrentRound(asset.assetId);
  const { hasEntered, refetch: refetchEntry } = useHasEntered(
    asset.assetId,
    roundIndex,
  );
  const { enterRound, isLoading: isEntering, hash } = useEnterRound();
  const [timeLeft, setTimeLeft] = useState<string>("--:--");

  // Transaction receipt tracking
  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    isError: isConfirmError
  } = useWaitForTransactionReceipt({
    hash,
  });

  // Handle transaction confirmation
  useEffect(() => {
    if (!hash) return;

    if (isConfirming) {
      toast({
        title: "Transaction Pending",
        description: (
          <div className="flex flex-col gap-2">
            <p>Waiting for confirmation...</p>
            <a
              href={`${BLOCK_EXPLORER_URL}/tx/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-primary hover:underline text-sm"
            >
              View on Explorer <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ),
      });
    }

    if (isConfirmed) {
      Promise.all([refetch?.(), refetchEntry()]).then(() => {
        toast({
          title: "Success!",
          description: (
            <div className="flex flex-col gap-2">
              <p>{asset.symbol} prediction confirmed on-chain</p>
              <a
                href={`${BLOCK_EXPLORER_URL}/tx/${hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-primary hover:underline text-sm"
              >
                View Transaction <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ),
        });
      });
    }

    if (isConfirmError) {
      toast({
        title: "Transaction Failed",
        description: (
          <div className="flex flex-col gap-2">
            <p>Transaction was reverted on-chain</p>
            <a
              href={`${BLOCK_EXPLORER_URL}/tx/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-primary hover:underline text-sm"
            >
              View Details <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ),
        variant: "destructive",
      });
      setPrediction(null);
    }
  }, [hash, isConfirming, isConfirmed, isConfirmError, asset.symbol, refetch, refetchEntry]);

  // Debug logging
  useEffect(() => {
    console.log(`[${asset.symbol}] Debug:`, {
      assetId: asset.assetId,
      isRegistered,
      roundIndex: roundIndex !== undefined ? roundIndex.toString() : 'undefined',
      round: round ? {
        initialized: round.initialized,
        lockTime: round.lockTime ? round.lockTime.toString() : 'undefined',
        lockTimeDate: round.lockTime ? new Date(Number(round.lockTime) * 1000).toISOString() : 'undefined',
        entryFee: round.entryFee ? round.entryFee.toString() : 'undefined',
        settled: round.settled,
      } : null,
      hasEntered,
      isRoundLoading,
    });
  }, [asset.symbol, asset.assetId, isRegistered, roundIndex, round, hasEntered, isRoundLoading]);

  useEffect(() => {
    if (!round || !round.lockTime) return;
    const update = () => {
      const diffMs = Number(round.lockTime) * 1000 - Date.now();
      if (diffMs <= 0) {
        setTimeLeft("Closed");
        return;
      }
      const minutes = Math.floor(diffMs / 60000);
      const seconds = Math.floor((diffMs % 60000) / 1000);
      setTimeLeft(`${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [round]);

  const entryFeeLabel = useMemo(() => {
    if (!round || !round.entryFee) return "--";
    return `${formatEther(round.entryFee)} ETH`;
  }, [round]);

  const isLocked = useMemo(() => {
    if (!round || !round.lockTime) return true;
    return Date.now() >= Number(round.lockTime) * 1000;
  }, [round]);

  const handlePredict = async (direction: "up" | "down") => {
    if (!round || typeof roundIndex === "undefined") return;
    try {
      setPrediction(direction);

      toast({
        title: "Encrypting Prediction",
        description: "Using FHE to encrypt your choice...",
      });

      await enterRound({
        assetId: asset.assetId,
        roundIndex,
        direction: direction === "up" ? 1 : 0,
        entryFee: round.entryFee,
      });

      // Success and confirmation handled by useEffect above
    } catch (error: any) {
      setPrediction(null);
      toast({
        title: "Transaction Rejected",
        description: error?.shortMessage ?? error?.message ?? "Failed to submit transaction",
        variant: "destructive",
      });
    }
  };

  const disabled =
    !round ||
    typeof roundIndex === "undefined" ||
    isLocked ||
    hasEntered ||
    isRoundLoading ||
    isEntering ||
    isConfirming;

  const helperText = !isRegistered
    ? "Asset not registered on-chain yet. Run setup script after deployment."
    : !round
      ? "Loading on-chain market state..."
      : isLocked
        ? "Entries closed for this hour"
        : hasEntered
          ? "You already entered this round"
          : "Encrypted position will be revealed only after settlement";

  return (
    <div className="group relative">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent rounded-2xl blur-xl group-hover:blur-2xl transition-all" />

      <div className="relative backdrop-blur-sm bg-card/80 rounded-2xl border border-border/50 p-6 hover:shadow-xl transition-all duration-300">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/90 p-2">
              <img src={asset.logo} alt={asset.symbol} className="w-full h-full object-contain" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground">{asset.symbol}</h3>
              <p className="text-sm text-muted-foreground">{asset.name}</p>
            </div>
          </div>

          <img src={asset.sparkline} alt={`${asset.symbol} 7d chart`} className="h-12 w-20 opacity-70" />
        </div>

        {/* Price Info */}
        <div className="mb-6">
          {isLoading || !price ? (
            <div className="h-12 bg-muted/30 rounded-lg animate-pulse" />
          ) : (
            <>
              <div
                className={cn(
                  "text-3xl font-bold mb-2 transition-colors duration-300",
                  priceChange === "up" && "text-green-500",
                  priceChange === "down" && "text-red-500",
                  priceChange === "neutral" && "text-foreground",
                )}
              >
                ${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </>
          )}
        </div>

        {/* Prediction Buttons */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Predict this hour</span>
            <span>Entry: {entryFeeLabel}</span>
          </div>
          <p className="text-xs text-muted-foreground">Lock countdown: {timeLeft}</p>

          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={() => handlePredict("up")}
              disabled={disabled}
              variant={prediction === "up" ? "default" : "outline"}
              className={cn(
                "h-12 font-semibold transition-all",
                prediction === "up"
                  ? "bg-success hover:bg-success/90 text-success-foreground border-success"
                  : "border-success/30 text-success hover:bg-success/10",
                disabled && "opacity-60 cursor-not-allowed",
              )}
            >
              <ArrowUpRight className="h-4 w-4 mr-2" />
              UP
            </Button>

            <Button
              onClick={() => handlePredict("down")}
              disabled={disabled}
              variant={prediction === "down" ? "default" : "outline"}
              className={cn(
                "h-12 font-semibold transition-all",
                prediction === "down"
                  ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground border-destructive"
                  : "border-destructive/30 text-destructive hover:bg-destructive/10",
                disabled && "opacity-60 cursor-not-allowed",
              )}
            >
              <ArrowDownRight className="h-4 w-4 mr-2" />
              DOWN
            </Button>
          </div>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-border/30 text-center text-xs text-muted-foreground">
          {helperText}
        </div>
      </div>
    </div>
  );
};

export default PredictionCard;
