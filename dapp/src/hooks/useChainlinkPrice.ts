import { useReadContract } from "wagmi";
import { CHAINLINK_PRICE_FEEDS, CHAINLINK_AGGREGATOR_ABI } from "@/config/chainlink";
import { useMemo, useEffect, useState } from "react";

export function useChainlinkPrice(symbol: string) {
  const feedAddress = CHAINLINK_PRICE_FEEDS[symbol];
  const [previousPrice, setPreviousPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState<"up" | "down" | "neutral">("neutral");

  const { data, isLoading, isError } = useReadContract({
    address: feedAddress,
    abi: CHAINLINK_AGGREGATOR_ABI,
    functionName: "latestRoundData",
    query: {
      refetchInterval: 1000, // Refetch every 1 second
    },
  });

  const price = useMemo(() => {
    if (!data) return null;
    const [, answer] = data;
    // Chainlink prices are in 8 decimals for USD pairs
    return Number(answer) / 1e8;
  }, [data]);

  // Track price changes
  useEffect(() => {
    if (price !== null && previousPrice !== null) {
      if (price > previousPrice) {
        setPriceChange("up");
      } else if (price < previousPrice) {
        setPriceChange("down");
      } else {
        setPriceChange("neutral");
      }
    }
    if (price !== null) {
      setPreviousPrice(price);
    }
  }, [price, previousPrice]);

  return {
    price,
    priceChange,
    isLoading,
    isError,
  };
}
