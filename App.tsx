import React, { useState, useEffect, useCallback } from 'react';
import { NetworkState, Pixel } from './types';
import { connectWallet, switchToNeuraNetwork, sendPixelTransaction } from './services/web3Service';
import { PRICE_PER_PIXEL } from './constants';
import ColorPicker from './components/ColorPicker';
import Grid from './components/Grid';

const App: React.FC = () => {
  // State
  const [pixels, setPixels] = useState<Map<string, Pixel>>(new Map());
  const [pendingPixels, setPendingPixels] = useState<Map<string, Pixel>>(new Map());
  const [selectedColor, setSelectedColor] = useState<string>('#FF0000');
  const [account, setAccount] = useState<string | null>(null);
  const [networkState, setNetworkState] = useState<NetworkState>(NetworkState.DISCONNECTED);
  const [zoom, setZoom] = useState<number>(1);
  const [isProcessingTx, setIsProcessingTx] = useState<boolean>(false);

  // Load initial dummy data (simulating blockchain read)
  useEffect(() => {
    const initialMap = new Map<string, Pixel>();
    // Add a few random pixels
    initialMap.set("5,5", { x: 5, y: 5, color: "#00FF00", owner: "0x123...456" });
    initialMap.set("10,10", { x: 10, y: 10, color: "#0000FF", owner: "0xABC...DEF" });
    setPixels(initialMap);
  }, []);

  const handleConnect = async () => {
    setNetworkState(NetworkState.CONNECTING);
    const acc = await connectWallet();
    if (acc) {
      setAccount(acc);
      const switched = await switchToNeuraNetwork();
      if (switched) {
        setNetworkState(NetworkState.CONNECTED);
      } else {
        setNetworkState(NetworkState.WRONG_NETWORK);
      }
    } else {
      setNetworkState(NetworkState.DISCONNECTED);
    }
  };

  const handlePixelClick = useCallback((x: number, y: number) => {
    if (networkState !== NetworkState.CONNECTED) {
      alert("Сначала подключите кошелек!");
      return;
    }

    setPendingPixels(prev => {
      // FIX: Explicitly type the Map constructor to avoid 'unknown' inference
      const newMap = new Map<string, Pixel>(prev);
      const key = `${x},${y}`;
      
      // Toggle logic: if clicking same pixel with same color, remove it (undo)
      const existing = newMap.get(key);
      if (existing && existing.color === selectedColor) {
        newMap.delete(key);
      } else {
        newMap.set(key, { x, y, color: selectedColor, owner: account! });
      }
      return newMap;
    });
  }, [networkState, selectedColor, account]);

  const handleConfirmDraw = async () => {
    if (!account) return;
    const pixelCount = pendingPixels.size;
    if (pixelCount === 0) return;

    setIsProcessingTx(true);
    
    // Web3 Transaction
    const txHash = await sendPixelTransaction(account, pixelCount);
    
    if (txHash) {
      console.log(`Transaction sent: ${txHash}`);
      // Optimistic update: Move pending to confirmed
      setPixels(prev => {
        const newMap = new Map(prev);
        pendingPixels.forEach((value, key) => {
          newMap.set(key, value);
        });
        return newMap;
      });
      setPendingPixels(new Map());
      alert(`Успех! Хэш транзакции: ${txHash}`);
    } else {
      alert("Ошибка транзакции или отмена.");
    }

    setIsProcessingTx(false);
  };

  const clearPending = () => {
    setPendingPixels(new Map());
  };

  const totalCost = (pendingPixels.size * PRICE_PER_PIXEL).toFixed(1);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center overflow-x-hidden">
      {/* Header */}
      <header className="w-full p-4 bg-slate-800 border-b border-slate-700 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-tr from-cyan-500 to-blue-500 rounded animate-pulse"></div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-400">
            Neura PixelBattle
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {networkState === NetworkState.CONNECTED && account ? (
            <div className="px-3 py-1 bg-green-900/50 border border-green-500/50 rounded-full text-sm text-green-400 font-mono">
              {account.slice(0, 6)}...{account.slice(-4)}
            </div>
          ) : (
            <button
              onClick={handleConnect}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold transition-all shadow-lg hover:shadow-blue-500/20"
            >
              Подключить кошелек
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full flex flex-col lg:flex-row gap-6 p-4 max-w-7xl">
        
        {/* Left Control Panel */}
        <aside className="w-full lg:w-80 flex flex-col gap-6 order-2 lg:order-1">
          
          {/* Instructions / Stats */}
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-xl text-sm space-y-2">
            <h2 className="text-lg font-bold mb-3 text-white">Статистика</h2>
            <div className="flex justify-between">
              <span className="text-slate-400">Цена за пиксель:</span>
              <span className="font-mono text-cyan-400">{PRICE_PER_PIXEL} TEST NEURA</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Выбрано пикселей:</span>
              <span className="font-mono text-white">{pendingPixels.size}</span>
            </div>
            <div className="border-t border-slate-700 pt-2 flex justify-between font-bold text-lg">
              <span>Итого:</span>
              <span className="text-cyan-400">{totalCost} NEURA</span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4">
               <button
                onClick={clearPending}
                className="py-2 rounded border border-red-500/50 text-red-400 hover:bg-red-900/20 transition-colors"
                disabled={pendingPixels.size === 0 || isProcessingTx}
              >
                Сброс
              </button>
              <button
                onClick={handleConfirmDraw}
                disabled={pendingPixels.size === 0 || isProcessingTx}
                className={`py-2 rounded font-bold text-white transition-all shadow-lg ${
                  pendingPixels.size > 0 && !isProcessingTx
                    ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:scale-105 shadow-green-500/20'
                    : 'bg-slate-600 opacity-50 cursor-not-allowed'
                }`}
              >
                {isProcessingTx ? 'Оплата...' : 'Купить'}
              </button>
            </div>
          </div>

           {/* Zoom Controls */}
           <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 shadow-xl flex justify-between items-center">
             <span className="text-slate-400 text-sm">Масштаб</span>
             <div className="flex gap-2">
                <button onClick={() => setZoom(Math.max(0.5, zoom - 0.1))} className="w-8 h-8 bg-slate-700 rounded hover:bg-slate-600">-</button>
                <span className="w-12 text-center leading-8 font-mono">{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom(Math.min(3, zoom + 0.1))} className="w-8 h-8 bg-slate-700 rounded hover:bg-slate-600">+</button>
             </div>
           </div>

           <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 text-xs text-slate-400">
             <p className="mb-2"><strong>Как играть:</strong></p>
             <ol className="list-decimal list-inside space-y-1">
               <li>Подключите кошелек</li>
               <li>Выберите цвет внизу</li>
               <li>Рисуйте на сетке</li>
               <li>Нажмите "Купить" для оплаты</li>
             </ol>
           </div>

        </aside>

        {/* Center Canvas */}
        <div className="flex-1 order-1 lg:order-2 flex flex-col items-center justify-start min-h-[500px] overflow-auto bg-slate-800/50 rounded-xl border border-slate-700 p-4 relative">
          <div className="overflow-auto max-w-full max-h-[80vh] pixel-grid border border-slate-600 shadow-2xl bg-black">
             <Grid 
                pixels={pixels} 
                pendingPixels={pendingPixels} 
                onPixelClick={handlePixelClick}
                scale={zoom}
             />
          </div>
        </div>

      </main>

      {/* Footer Palette (Sticky) */}
      <div className="sticky bottom-0 w-full bg-slate-900/90 backdrop-blur-md border-t border-slate-700 p-4 z-40 flex justify-center">
        <ColorPicker selectedColor={selectedColor} onSelectColor={setSelectedColor} />
      </div>

    </div>
  );
};

export default App;