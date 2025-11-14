import { bytesToHex, getAddress } from "viem";
import type { Address } from "viem";
import { HELIOS_PARITY_POOL_ADDRESS } from "@/config/contracts";

declare global {
  interface Window {
    RelayerSDK?: any;
    relayerSDK?: any;
    ethereum?: any;
    okxwallet?: any;
  }
}

let fheInstance: any = null;
let initPromise: Promise<any> | null = null;

const getSdk = () => {
  if (typeof window === "undefined") throw new Error("FHE SDK requires browser context");
  const sdk = window.RelayerSDK || window.relayerSDK;
  if (!sdk) throw new Error("Relayer SDK script not loaded");
  return sdk;
};

const getProvider = () => window.ethereum || window.okxwallet?.provider || window.okxwallet;

export async function initializeFHE(provider?: any) {
  if (fheInstance) return fheInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const sdk = getSdk();
    const { initSDK, createInstance, SepoliaConfig } = sdk;
    await initSDK();
    const networkProvider = provider || getProvider();
    if (!networkProvider) {
      throw new Error("No wallet provider detected");
    }

    fheInstance = await createInstance({
      ...SepoliaConfig,
      network: networkProvider,
    });
    return fheInstance;
  })();

  return initPromise;
}

export async function encryptDirection(direction: number, userAddress: Address) {
  if (direction !== 0 && direction !== 1) {
    throw new Error("Direction must be 0 (Down) or 1 (Up)");
  }

  const instance = await initializeFHE(getProvider());
  const contractAddr = getAddress(HELIOS_PARITY_POOL_ADDRESS);
  const userAddr = getAddress(userAddress);

  const input = instance.createEncryptedInput(contractAddr, userAddr);
  input.add8(direction);

  const { handles, inputProof } = await input.encrypt();

  return {
    encryptedData: bytesToHex(handles[0]) as `0x${string}`,
    proof: bytesToHex(inputProof) as `0x${string}`,
  };
}
