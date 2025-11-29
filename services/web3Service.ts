import { NEURA_CHAIN_ID, NEURA_CHAIN_NAME, NEURA_RPC_URL, NEURA_SYMBOL, NEURA_DECIMALS, GAME_CONTRACT_ADDRESS, PRICE_PER_PIXEL } from '../constants';

// Helper to check for window.ethereum
const getEthereum = () => {
  if (typeof window !== 'undefined' && (window as any).ethereum) {
    return (window as any).ethereum;
  }
  return null;
};

export const connectWallet = async (): Promise<string | null> => {
  const ethereum = getEthereum();
  if (!ethereum) {
    alert("Пожалуйста, установите Metamask или другой Web3 кошелек.");
    return null;
  }

  try {
    const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
    return accounts[0];
  } catch (error) {
    console.error("User rejected connection", error);
    return null;
  }
};

export const switchToNeuraNetwork = async (): Promise<boolean> => {
  const ethereum = getEthereum();
  if (!ethereum) return false;

  try {
    await ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: NEURA_CHAIN_ID }],
    });
    return true;
  } catch (switchError: any) {
    // This error code indicates that the chain has not been added to MetaMask.
    if (switchError.code === 4902) {
      try {
        await ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: NEURA_CHAIN_ID,
              chainName: NEURA_CHAIN_NAME,
              nativeCurrency: {
                name: NEURA_SYMBOL,
                symbol: NEURA_SYMBOL, // 2-6 characters long
                decimals: NEURA_DECIMALS,
              },
              rpcUrls: [NEURA_RPC_URL],
            },
          ],
        });
        return true;
      } catch (addError) {
        console.error("Failed to add Neura network", addError);
        return false;
      }
    }
    console.error("Failed to switch network", switchError);
    return false;
  }
};

export const sendPixelTransaction = async (account: string, count: number): Promise<string | null> => {
  const ethereum = getEthereum();
  if (!ethereum) return null;

  const totalCost = (count * PRICE_PER_PIXEL).toFixed(4);
  // Convert to Wei (assuming 18 decimals)
  // Simplified conversion for demo. In prod use ethers.utils.parseEther
  const weiValue = (parseFloat(totalCost) * 1e18).toString(16); 

  try {
    const transactionParameters = {
      to: GAME_CONTRACT_ADDRESS, // Contract address
      from: account, // User's active address.
      value: "0x" + BigInt(Math.floor(parseFloat(totalCost) * 1e18)).toString(16), // Value in wei
      chainId: NEURA_CHAIN_ID, 
    };

    const txHash = await ethereum.request({
      method: 'eth_sendTransaction',
      params: [transactionParameters],
    });

    return txHash;
  } catch (error) {
    console.error("Transaction failed", error);
    return null;
  }
};
