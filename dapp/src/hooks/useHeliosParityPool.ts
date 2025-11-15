import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
} from "wagmi";
import { useMemo, useState } from "react";
import { stringToHex, type Address } from "viem";
import {
  HELIOS_PARITY_POOL_ABI,
  HELIOS_PARITY_POOL_ADDRESS,
  IS_CONTRACT_CONFIGURED,
} from "@/config/contracts";
import { encryptDirection } from "@/lib/fhe";

type AssetTuple = readonly [boolean, boolean, Address, bigint, bigint, bigint, bigint];
type RoundTuple = readonly [
  boolean,
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
  number,
  boolean,
  boolean,
  boolean,
  bigint,
  bigint
];
type EntryTuple = readonly [boolean, boolean, bigint];

export type AssetConfig = {
  exists: boolean;
  active: boolean;
  feed: Address;
  entryFee: bigint;
  feeBps: bigint;
  interval: bigint;
  latestRound: bigint;
};

export type RoundView = {
  initialized: boolean;
  startTime: bigint;
  lockTime: bigint;
  settleTime: bigint;
  entryFee: bigint;
  prizePool: bigint;
  distributablePool: bigint;
  openPrice: bigint;
  closePrice: bigint;
  winningSide: number;
  settled: boolean;
  exposureReady: boolean;
  pushAll: boolean;
  winnerCount: bigint;
  totalEntries: bigint;
};

export type PlayerBet = {
  assetId: `0x${string}`;
  roundIndex: bigint;
  exists: boolean;
  claimed: boolean;
  stake: bigint;
  settled: boolean;
  pushAll: boolean;
  exposureReady: boolean;
  winningSide: number;
  entryFee: bigint;
  prizePool: bigint;
  distributablePool: bigint;
  winnerCount: bigint;
  openPrice: bigint;
  closePrice: bigint;
};

const toAssetKey = (assetId?: string) =>
  assetId ? (stringToHex(assetId, { size: 32 }) as `0x${string}`) : undefined;

export function useAvailableAssetIds() {
  const query = useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "assetIds",
    query: {
      enabled: IS_CONTRACT_CONFIGURED,
      staleTime: 60_000,
    },
  });
  const ids = (query.data as `0x${string}`[] | undefined) ?? [];
  return {
    ...query,
    assetIds: ids,
  };
}

const mapAssetTuple = (data?: AssetTuple | any): AssetConfig | undefined => {
  if (!data) return undefined;

  // Handle both tuple array and struct object formats
  if (Array.isArray(data)) {
    return {
      exists: data[0],
      active: data[1],
      feed: data[2],
      entryFee: data[3],
      feeBps: data[4],
      interval: data[5],
      latestRound: data[6],
    };
  } else {
    // Struct object format
    return {
      exists: data.exists,
      active: data.active,
      feed: data.feed,
      entryFee: data.entryFee,
      feeBps: data.feeBps,
      interval: data.interval,
      latestRound: data.latestRound,
    };
  }
};

const mapRoundTuple = (data?: RoundTuple | any): RoundView | undefined => {
  if (!data) return undefined;

  // Handle both tuple array and struct object formats
  if (Array.isArray(data)) {
    return {
      initialized: data[0],
      startTime: data[1],
      lockTime: data[2],
      settleTime: data[3],
      entryFee: data[4],
      prizePool: data[5],
      distributablePool: data[6],
      openPrice: data[7],
      closePrice: data[8],
      winningSide: data[9],
      settled: data[10],
      exposureReady: data[11],
      pushAll: data[12],
      winnerCount: data[13],
      totalEntries: data[14],
    };
  } else {
    // Struct object format
    return {
      initialized: data.initialized,
      startTime: data.startTime,
      lockTime: data.lockTime,
      settleTime: data.settleTime,
      entryFee: data.entryFee,
      prizePool: data.prizePool,
      distributablePool: data.distributablePool,
      openPrice: data.openPrice,
      closePrice: data.closePrice,
      winningSide: data.winningSide,
      settled: data.settled,
      exposureReady: data.exposureReady,
      pushAll: data.pushAll,
      winnerCount: data.winnerCount,
      totalEntries: data.totalEntries,
    };
  }
};

export function useAssetConfig(assetId?: string) {
  const assetKey = toAssetKey(assetId);
  const { assetIds } = useAvailableAssetIds();
  const isRegistered = assetKey
    ? assetIds.some((id) => id.toLowerCase() === assetKey.toLowerCase())
    : false;

  const query = useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "getAsset",
    args: assetKey ? [assetKey] : undefined,
    query: { enabled: Boolean(assetKey && isRegistered) },
  });

  const asset = useMemo(() => mapAssetTuple(query.data as AssetTuple | undefined), [query.data]);
  return { ...query, asset, isRegistered };
}

export function useCurrentRound(assetId?: string) {
  const assetKey = toAssetKey(assetId);
  const { assetIds, isLoading: idsLoading } = useAvailableAssetIds();
  const isRegistered = assetKey
    ? assetIds.some((id) => id.toLowerCase() === assetKey.toLowerCase())
    : false;

  const roundIndexQuery = useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "currentRoundIndex",
    args: assetKey ? [assetKey] : undefined,
    query: { enabled: Boolean(assetKey && isRegistered && IS_CONTRACT_CONFIGURED) },
  });

  const roundQuery = useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "getRound",
    args:
      assetKey && typeof roundIndexQuery.data !== "undefined"
        ? [assetKey, roundIndexQuery.data]
        : undefined,
    query: {
      enabled: Boolean(
        assetKey && typeof roundIndexQuery.data !== "undefined" && isRegistered && IS_CONTRACT_CONFIGURED
      ),
    },
  });

  const round = useMemo(
    () => mapRoundTuple(roundQuery.data as RoundTuple | undefined),
    [roundQuery.data]
  );

  return {
    roundIndex: roundIndexQuery.data as bigint | undefined,
    round,
    isLoading: idsLoading || roundIndexQuery.isLoading || roundQuery.isLoading,
    isRegistered,
    refetch: () => {
      roundIndexQuery.refetch?.();
      roundQuery.refetch?.();
    },
  };
}

export function useLatestFinishedRound(assetId?: string) {
  const assetKey = toAssetKey(assetId);
  return useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "latestFinishedRound",
    args: assetKey ? [assetKey] : undefined,
    query: { enabled: Boolean(assetKey) },
  });
}

export interface EnterRoundParams {
  assetId: string;
  roundIndex: bigint;
  direction: 0 | 1;
  entryFee: bigint;
}

export function useEnterRound() {
  const { address } = useAccount();
  const { writeContractAsync, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  const [isEncrypting, setIsEncrypting] = useState(false);

  const enterRound = async ({ assetId, roundIndex, direction, entryFee }: EnterRoundParams) => {
    if (!address) throw new Error("Wallet not connected");
    if (typeof roundIndex === "undefined") throw new Error("Round index missing");

    setIsEncrypting(true);
    try {
      const { encryptedData, proof } = await encryptDirection(direction, address);
      await writeContractAsync({
        address: HELIOS_PARITY_POOL_ADDRESS,
        abi: HELIOS_PARITY_POOL_ABI,
        functionName: "enterRound",
        args: [toAssetKey(assetId)!, roundIndex, encryptedData, proof],
        value: entryFee,
      });
    } finally {
      setIsEncrypting(false);
    }
  };

  return {
    enterRound,
    isLoading: isPending || isEncrypting || isConfirming,
    isEncrypting,
    isConfirming,
    isSuccess,
    error,
    hash,
  };
}

export interface ClaimPrizeParams {
  assetId: string;
  roundIndex: bigint;
  revealedChoice: 0 | 1;
  proof: `0x${string}`;
}

export function useClaimPrize() {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const claimPrize = async ({ assetId, roundIndex, revealedChoice, proof }: ClaimPrizeParams) => {
    await writeContractAsync({
      address: HELIOS_PARITY_POOL_ADDRESS,
      abi: HELIOS_PARITY_POOL_ABI,
      functionName: "claimPrize",
      args: [toAssetKey(assetId)!, roundIndex, revealedChoice, proof],
    });
  };

  return {
    claimPrize,
    isLoading: isPending || isConfirming,
    isSuccess,
    hash,
  };
}

export function useClaimRefund() {
  const { writeContractAsync, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const claimRefund = async (assetId: string, roundIndex: bigint) => {
    await writeContractAsync({
      address: HELIOS_PARITY_POOL_ADDRESS,
      abi: HELIOS_PARITY_POOL_ABI,
      functionName: "claimRefund",
      args: [toAssetKey(assetId)!, roundIndex],
    });
  };

  return {
    claimRefund,
    isLoading: isPending || isConfirming,
    isSuccess,
    hash,
  };
}

export function usePlayerBetCount(player?: Address) {
  const { address } = useAccount();
  const target = player ?? address;

  return useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "getPlayerBetCount",
    args: target ? [target] : undefined,
    query: {
      enabled: Boolean(target && IS_CONTRACT_CONFIGURED),
      refetchInterval: 30_000,
    },
  });
}

export function usePlayerBetHistory(offset = 0n, count = 20n, player?: Address) {
  const { address } = useAccount();
  const target = player ?? address;

  const query = useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "getPlayerBets",
    args: target && count > 0n ? [target, offset, count] : undefined,
    query: {
      enabled: Boolean(target && count > 0n && IS_CONTRACT_CONFIGURED),
    },
  });

  return {
    ...query,
    bets: query.data as PlayerBet[] | undefined,
  };
}

export function useHasEntered(assetId?: string, roundIndex?: bigint) {
  const { address } = useAccount();
  const assetKey = toAssetKey(assetId);

  const { data, isLoading, refetch } = useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "hasEntered",
    args:
      assetKey && typeof roundIndex !== "undefined" && address
        ? [assetKey, roundIndex, address]
        : undefined,
    query: {
      enabled: Boolean(assetKey && typeof roundIndex !== "undefined" && address && IS_CONTRACT_CONFIGURED),
    },
  });

  return {
    hasEntered: Boolean(data),
    isLoading,
    refetch,
  };
}

export function useRoundEntry(assetId?: string, roundIndex?: bigint) {
  const { address } = useAccount();
  const assetKey = toAssetKey(assetId);

  return useReadContract({
    address: HELIOS_PARITY_POOL_ADDRESS,
    abi: HELIOS_PARITY_POOL_ABI,
    functionName: "getPlayerEntry",
    args:
      assetKey && typeof roundIndex !== "undefined" && address
        ? [assetKey, roundIndex, address]
        : undefined,
    query: {
      enabled: Boolean(assetKey && typeof roundIndex !== "undefined" && address && IS_CONTRACT_CONFIGURED),
    },
  });
}
