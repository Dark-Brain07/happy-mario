import React, { useState, useEffect, useRef } from 'react';
import { Trophy, Heart, Coins, Star, Wallet, X, Crown } from 'lucide-react';

declare global {
  interface Window {
    ethereum?: any;
    coinbaseWalletExtension?: any;
    rainbow?: any;
  }
}

const CONTRACT_ADDRESS = "0x7D7B2E1C6Cf1577848b20F6CB4D9B747201cA46E";
const CONTRACT_ABI = [
  "function submitScore(uint96 _score, uint16 _level, uint32 _coins) external",
  "function getPlayerStats(address _player) view returns (uint96, uint32, uint32, uint32)",
  "function getLeaderboard() view returns (tuple(address player, uint96 score, uint32 timestamp, uint16 level)[])"
];

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const GRAVITY = 0.5;
const JUMP_STRENGTH = -12;
const MOVE_SPEED = 5;
const TILE_SIZE = 40;

const HappyMario: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameover'>('menu');
  const [score, setScore] = useState<number>(0);
  const [coins, setCoins] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [level, setLevel] = useState<number>(1);
  const [highScore, setHighScore] = useState<number>(0);
  const [totalGames, setTotalGames] = useState<number>(0);
  const [totalCoins, setTotalCoins] = useState<number>(0);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletProvider, setWalletProvider] = useState<any>(null);
  const [showWalletMenu, setShowWalletMenu] = useState<boolean>(false);
  
  const playerRef = useRef({
    x: 100,
    y: 400,
    width: 32,
    height: 32,
    velocityX: 0,
    velocityY: 0,
    onGround: false,
    direction: 'right' as 'left' | 'right',
    frame: 0
  });
  
  const keysRef = useRef<Record<string, boolean>>({});
  const platformsRef = useRef<any[]>([]);
  const enemiesRef = useRef<any[]>([]);
  const coinsListRef = useRef<any[]>([]);
  const blocksRef = useRef<any[]>([]);
  const cameraXRef = useRef<number>(0);
  
  useEffect(() => {
    generateLevel(level);
  }, [level]);
  
  const generateLevel = (lvl: number) => {
    platformsRef.current = [];
    enemiesRef.current = [];
    coinsListRef.current = [];
    blocksRef.current = [];
    
    // Ground
    for (let i = 0; i < 50; i++) {
      platformsRef.current.push({
        x: i * TILE_SIZE,
        y: GAME_HEIGHT - TILE_SIZE,
        width: TILE_SIZE,
        height: TILE_SIZE,
        type: 'ground'
      });
    }
    
    // Platforms
    const numPlatforms = 8 + lvl * 2;
    for (let i = 0; i < numPlatforms; i++) {
      const x = 200 + i * 150 + Math.random() * 100;
      const y = 300 + Math.random() * 150;
      const width = TILE_SIZE * (2 + Math.floor(Math.random() * 3));
      
      platformsRef.current.push({
        x,
        y,
        width,
        height: TILE_SIZE,
        type: 'platform'
      });
      
      // Add coins on platforms
      if (Math.random() > 0.4) {
        coinsListRef.current.push({
          x: x + width / 2,
          y: y - TILE_SIZE - 10,
          size: 20,
          collected: false,
          frame: 0
        });
      }
    }
    
    // Enemies
    const numEnemies = 3 + lvl;
    for (let i = 0; i < numEnemies; i++) {
      enemiesRef.current.push({
        x: 300 + i * 250,
        y: GAME_HEIGHT - TILE_SIZE - 32,
        width: 32,
        height: 32,
        velocityX: 2,
        direction: 'right' as 'left' | 'right',
        frame: 0
      });
    }
    
    // Question blocks
    for (let i = 0; i < 5; i++) {
      blocksRef.current.push({
        x: 400 + i * 180,
        y: 250,
        size: TILE_SIZE,
        hit: false,
        frame: 0
      });
    }
  };
  
  const drawMario = (ctx: CanvasRenderingContext2D) => {
    const player = playerRef.current;
    const x = player.x - cameraXRef.current;
    const y = player.y;
    
    // Mario body
    ctx.fillStyle = '#E60012';
    ctx.fillRect(x + 8, y + 8, 16, 8);
    ctx.fillRect(x + 4, y + 16, 24, 8);
    
    // Overalls
    ctx.fillStyle = '#0000FF';
    ctx.fillRect(x + 8, y + 16, 8, 8);
    ctx.fillRect(x + 16, y + 16, 8, 8);
    ctx.fillRect(x + 8, y + 24, 16, 8);
    
    // Face
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(x + 8, y + 4, 16, 8);
    
    // Hat
    ctx.fillStyle = '#E60012';
    ctx.fillRect(x + 4, y, 24, 4);
    
    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 10, y + 6, 2, 2);
    ctx.fillRect(x + 20, y + 6, 2, 2);
    
    // Mustache
    ctx.fillStyle = '#5C3317';
    ctx.fillRect(x + 8, y + 10, 4, 2);
    ctx.fillRect(x + 20, y + 10, 4, 2);
  };
  
  const drawEnemy = (ctx: CanvasRenderingContext2D, enemy: any) => {
    const x = enemy.x - cameraXRef.current;
    const y = enemy.y;
    
    // Goomba body
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + 4, y + 8, 24, 16);
    
    // Eyes
    ctx.fillStyle = '#FFF';
    ctx.fillRect(x + 8, y + 12, 6, 6);
    ctx.fillRect(x + 18, y + 12, 6, 6);
    
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 10, y + 14, 3, 3);
    ctx.fillRect(x + 20, y + 14, 3, 3);
    
    // Feet
    ctx.fillStyle = '#654321';
    ctx.fillRect(x, y + 24, 10, 8);
    ctx.fillRect(x + 22, y + 24, 10, 8);
  };
  
  const drawCoin = (ctx: CanvasRenderingContext2D, coin: any) => {
    if (coin.collected) return;
    
    const x = coin.x - cameraXRef.current;
    const y = coin.y + Math.sin(coin.frame * 0.1) * 3;
    
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(x, y, coin.size / 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, coin.size / 3, 0, Math.PI * 2);
    ctx.fill();
    
    coin.frame++;
  };
  
  const drawPlatform = (ctx: CanvasRenderingContext2D, platform: any) => {
    const x = platform.x - cameraXRef.current;
    const y = platform.y;
    
    if (platform.type === 'ground') {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(x, y, platform.width, platform.height);
      
      ctx.fillStyle = '#654321';
      ctx.fillRect(x, y, platform.width, 8);
    } else {
      ctx.fillStyle = '#D2691E';
      ctx.fillRect(x, y, platform.width, platform.height);
      
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, platform.width, platform.height);
    }
  };
  
  const drawBlock = (ctx: CanvasRenderingContext2D, block: any) => {
    const x = block.x - cameraXRef.current;
    const y = block.y + (block.hit ? -5 : 0);
    
    ctx.fillStyle = block.hit ? '#8B4513' : '#FFD700';
    ctx.fillRect(x, y, block.size, block.size);
    
    if (!block.hit) {
      ctx.fillStyle = '#FFA500';
      ctx.fillRect(x + 10, y + 10, 20, 20);
      ctx.fillStyle = '#000';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('?', x + 13, y + 28);
    }
  };
  
  const drawBackground = (ctx: CanvasRenderingContext2D) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, '#5C9EFF');
    gradient.addColorStop(1, '#87CEEB');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 5; i++) {
      const x = (i * 200 - cameraXRef.current * 0.5) % GAME_WIDTH;
      ctx.beginPath();
      ctx.arc(x + 50, 80 + i * 40, 30, 0, Math.PI * 2);
      ctx.arc(x + 80, 80 + i * 40, 40, 0, Math.PI * 2);
      ctx.arc(x + 110, 80 + i * 40, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  
  const checkCollision = (rect1: any, rect2: any): boolean => {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
  };
  
  const updateGame = () => {
    const player = playerRef.current;
    
    // Input
    if (keysRef.current['ArrowLeft'] || keysRef.current['a']) {
      player.velocityX = -MOVE_SPEED;
      player.direction = 'left';
    } else if (keysRef.current['ArrowRight'] || keysRef.current['d']) {
      player.velocityX = MOVE_SPEED;
      player.direction = 'right';
    } else {
      player.velocityX = 0;
    }
    
    if ((keysRef.current['ArrowUp'] || keysRef.current['w'] || keysRef.current[' ']) && player.onGround) {
      player.velocityY = JUMP_STRENGTH;
      player.onGround = false;
    }
    
    // Gravity
    player.velocityY += GRAVITY;
    
    // Update position
    player.x += player.velocityX;
    player.y += player.velocityY;
    
    // Platform collision
    player.onGround = false;
    
    platformsRef.current.forEach(platform => {
      if (checkCollision(player, platform)) {
        if (player.velocityY > 0) {
          player.y = platform.y - player.height;
          player.velocityY = 0;
          player.onGround = true;
        }
      }
    });
    
    // Block collision
    blocksRef.current.forEach(block => {
      const blockRect = { x: block.x, y: block.y, width: block.size, height: block.size };
      if (checkCollision(player, blockRect)) {
        if (player.velocityY < 0 && !block.hit) {
          block.hit = true;
          setCoins(prev => prev + 5);
          setScore(prev => prev + 100);
        }
      }
    });
    
    // Coin collision
    coinsListRef.current.forEach(coin => {
      if (!coin.collected) {
        const coinRect = { x: coin.x - coin.size / 2, y: coin.y - coin.size / 2, width: coin.size, height: coin.size };
        if (checkCollision(player, coinRect)) {
          coin.collected = true;
          setCoins(prev => prev + 1);
          setScore(prev => prev + 50);
        }
      }
    });
    
    // Enemy collision
    enemiesRef.current.forEach(enemy => {
      if (checkCollision(player, enemy)) {
        if (player.velocityY > 0 && player.y < enemy.y) {
          enemy.y = -100;
          player.velocityY = JUMP_STRENGTH / 2;
          setScore(prev => prev + 200);
        } else {
          setLives(prev => prev - 1);
          player.x = 100;
          player.y = 400;
        }
      }
      
      enemy.x += enemy.velocityX;
      
      if (enemy.x < 0 || enemy.x > 2000) {
        enemy.velocityX *= -1;
        enemy.direction = enemy.direction === 'left' ? 'right' : 'left';
      }
      
      enemy.frame++;
    });
    
    // Camera follow
    cameraXRef.current = Math.max(0, player.x - GAME_WIDTH / 3);
    
    // Death boundary
    if (player.y > GAME_HEIGHT) {
      setLives(prev => prev - 1);
      player.x = 100;
      player.y = 400;
      player.velocityY = 0;
    }
    
    // Level completion
    if (player.x > 1800) {
      setLevel(prev => prev + 1);
      player.x = 100;
      player.y = 400;
      cameraXRef.current = 0;
    }
  };
  
  const gameLoop = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    updateGame();
    
    drawBackground(ctx);
    platformsRef.current.forEach(p => drawPlatform(ctx, p));
    blocksRef.current.forEach(b => drawBlock(ctx, b));
    coinsListRef.current.forEach(c => drawCoin(ctx, c));
    enemiesRef.current.forEach(e => drawEnemy(ctx, e));
    drawMario(ctx);
  };
  
  useEffect(() => {
    if (gameState === 'playing') {
      gameLoopRef.current = setInterval(gameLoop, 1000 / 60);
      return () => {
        if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      };
    }
  }, [gameState]);
  
  useEffect(() => {
    if (lives <= 0 && gameState === 'playing') {
      setGameState('gameover');
      if (score > highScore) setHighScore(score);
    }
  }, [lives]);
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keysRef.current[e.key] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);
  
  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setCoins(0);
    setLives(3);
    setLevel(1);
    playerRef.current = { x: 100, y: 400, width: 32, height: 32, velocityX: 0, velocityY: 0, onGround: false, direction: 'right', frame: 0 };
    cameraXRef.current = 0;
  };
  
  const connectWallet = async (walletType: string) => {
    try {
      let provider;
      if (walletType === 'metamask' && window.ethereum) provider = window.ethereum;
      else if (walletType === 'coinbase' && window.coinbaseWalletExtension) provider = window.coinbaseWalletExtension;
      else if (walletType === 'rainbow' && window.rainbow) provider = window.rainbow;
      else {
        alert(`${walletType} wallet not found!`);
        return;
      }

      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      const chainId = await provider.request({ method: 'eth_chainId' });
      
      if (chainId !== '0x2105') {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x2105' }],
        }).catch(async () => {
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0x2105',
              chainName: 'Base Mainnet',
              rpcUrls: ['https://mainnet.base.org'],
              nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
              blockExplorerUrls: ['https://basescan.org']
            }]
          });
        });
      }

      setWalletAddress(accounts[0]);
      setWalletProvider(provider);
      setShowWalletMenu(false);
      await loadPlayerData(accounts[0], provider);
    } catch (error) {
      console.error('Wallet error:', error);
      alert('Failed to connect wallet');
    }
  };

  const loadPlayerData = async (address: string, provider: any) => {
    try {
      const ethers = await import('ethers');
      const web3Provider = new ethers.providers.Web3Provider(provider);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, web3Provider);
      
      const stats = await contract.getPlayerStats(address);
      setHighScore(stats[0].toNumber());
      setTotalGames(stats[1].toNumber());
      setTotalCoins(stats[2].toNumber());
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const submitScoreToBlockchain = async () => {
    if (!walletAddress || !walletProvider) {
      alert('Connect wallet first!');
      return;
    }
    
    try {
      const ethers = await import('ethers');
      const web3Provider = new ethers.providers.Web3Provider(walletProvider);
      const signer = web3Provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      const tx = await contract.submitScore(score, level, coins);
      alert('Submitting score...');
      await tx.wait();
      alert('Score saved! 🎉');
      
      await loadPlayerData(walletAddress, walletProvider);
    } catch (error: any) {
      console.error('Submit error:', error);
      alert(`Failed: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-400 to-blue-600 text-white flex flex-col items-center justify-center p-4">
      {gameState === 'menu' && (
        <div className="max-w-2xl w-full space-y-6 animate-fade-in">
          <div className="text-center bg-red-600/90 backdrop-blur-sm p-8 rounded-3xl border-4 border-yellow-400 shadow-2xl">
            <h1 className="text-6xl font-bold mb-2 text-white" style={{textShadow: '4px 4px 0 #000'}}>
              HAPPY MARIO
            </h1>
            <p className="text-2xl text-yellow-300 mb-4">🍄 Platformer Adventure! 🍄</p>
            
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-white/20 p-4 rounded-xl border-2 border-yellow-400">
                <Crown className="w-6 h-6 mx-auto mb-1 text-yellow-300" />
                <p className="text-sm">High Score</p>
                <p className="text-2xl font-bold">{highScore}</p>
              </div>
              <div className="bg-white/20 p-4 rounded-xl border-2 border-yellow-400">
                <Star className="w-6 h-6 mx-auto mb-1 text-yellow-300" />
                <p className="text-sm">Games</p>
                <p className="text-2xl font-bold">{totalGames}</p>
              </div>
              <div className="bg-white/20 p-4 rounded-xl border-2 border-yellow-400">
                <Coins className="w-6 h-6 mx-auto mb-1 text-yellow-300" />
                <p className="text-sm">Total Coins</p>
                <p className="text-2xl font-bold">{totalCoins}</p>
              </div>
            </div>
            
            <div className="bg-green-600/50 p-4 rounded-xl border-2 border-white mb-6">
              <p className="text-sm"><strong>Controls:</strong> Arrow Keys / WASD / Space to Jump</p>
              <p className="text-xs mt-1">Collect coins • Jump on enemies • Reach the flag!</p>
            </div>
            
            <button onClick={startGame} className="w-full py-4 bg-green-600 hover:bg-green-700 rounded-xl border-4 border-white font-bold text-2xl shadow-lg transform hover:scale-105 transition-all mb-4">
              🎮 START GAME
            </button>
            
            {walletAddress ? (
              <button onClick={() => setWalletAddress(null)} className="w-full py-3 bg-red-600 hover:bg-red-700 rounded-lg border-2 border-white font-bold">
                {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
              </button>
            ) : (
              <button onClick={() => setShowWalletMenu(true)} className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg border-2 border-white font-bold">
                <Wallet className="w-5 h-5 inline mr-2" />
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      )}

      {gameState === 'playing' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-black/60 p-4 rounded-xl">
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-400" />
              <span className="text-2xl font-bold">{score}</span>
            </div>
            <div className="flex gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart key={i} className={`w-8 h-8 ${i < lives ? 'text-red-500 fill-red-500' : 'text-gray-600'}`} />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Coins className="w-6 h-6 text-yellow-400" />
              <span className="text-2xl font-bold">{coins}</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-6 h-6 text-yellow-400" />
              <span className="text-xl font-bold">LV {level}</span>
            </div>
          </div>
          <canvas ref={canvasRef} width={GAME_WIDTH} height={GAME_HEIGHT} className="border-4 border-yellow-400 rounded-xl shadow-2xl" />
        </div>
      )}

      {gameState === 'gameover' && (
        <div className="max-w-md w-full space-y-4 animate-fade-in">
          <div className="bg-red-600/90 backdrop-blur-sm p-8 rounded-2xl border-4 border-yellow-400 text-center">
            <h2 className="text-4xl font-bold mb-4" style={{textShadow: '2px 2px 0 #000'}}>GAME OVER!</h2>
            <div className="bg-white/20 p-6 rounded-xl border-2 border-yellow-400 mb-4">
              <p className="mb-1">Final Score</p>
              <p className="text-5xl font-bold">{score}</p>
              <p className="text-sm mt-2">Coins: {coins} | Level: {level}</p>
            </div>
            {score > highScore && (
              <div className="bg-green-600 p-4 rounded-xl mb-4 animate-pulse">
                <p className="text-xl font-bold">🎉 NEW HIGH SCORE! 🎉</p>
              </div>
            )}
            <div className="space-y-3">
              <button onClick={startGame} className="w-full py-4 bg-green-600 hover:bg-green-700 rounded-xl border-4 border-white font-bold text-xl">
                🔄 PLAY AGAIN
              </button>
              {walletAddress && (
                <button onClick={submitScoreToBlockchain} className="w-full py-4 bg-blue-600 hover:bg-blue-700 rounded-xl border-4 border-white font-bold text-xl">
                  💾 SAVE TO BLOCKCHAIN
                </button>
              )}
              <button onClick={() => setGameState('menu')} className="w-full py-3 bg-gray-700 hover:bg-gray-600 rounded-lg border-2 border-white font-bold">
                🏠 MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {showWalletMenu && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-red-600 p-8 rounded-2xl border-4 border-yellow-400 max-w-md w-full">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Connect Wallet</h2>
              <button onClick={() => setShowWalletMenu(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-3">
              <button onClick={() => connectWallet('metamask')} className="w-full py-4 bg-orange-600 hover:bg-orange-700 rounded-xl border-2 border-white font-bold text-lg">
                🦊 MetaMask
              </button>
              <button onClick={() => connectWallet('coinbase')} className="w-full py-4 bg-blue-600 hover:bg-blue-700 rounded-xl border-2 border-white font-bold text-lg">
                🔵 Coinbase Wallet
              </button>
              <button onClick={() => connectWallet('rainbow')} className="w-full py-4 bg-gradient-to-r from-pink-600 to-purple-600 rounded-xl border-2 border-white font-bold text-lg">
                🌈 Rainbow
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HappyMario;
