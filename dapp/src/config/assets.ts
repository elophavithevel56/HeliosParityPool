export type SupportedAsset = {
  assetId: string;
  symbol: "BTC" | "ETH";
  name: string;
  color: string;
  logo: string;
  sparkline: string;
};

export const SUPPORTED_ASSETS: SupportedAsset[] = [
  {
    assetId: "BTC_USD",
    symbol: "BTC",
    name: "Bitcoin",
    color: "#F7931A",
    logo: "https://assets.coingecko.com/coins/images/1/standard/bitcoin.png?1696501400",
    sparkline: "https://www.coingecko.com/coins/1/sparkline.svg",
  },
  {
    assetId: "ETH_USD",
    symbol: "ETH",
    name: "Ethereum",
    color: "#627EEA",
    logo: "https://assets.coingecko.com/coins/images/279/standard/ethereum.png?1696501628",
    sparkline: "https://www.coingecko.com/coins/279/sparkline.svg",
  },
];
