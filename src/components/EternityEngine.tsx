import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, Shield, Coins, Globe, Building2, TrendingUp, Users, 
  Sparkles, FileText, Navigation, Flame, UserCheck, RefreshCw, 
  DollarSign, Check, AlertTriangle, Eye, Skull, ShoppingCart, Award
} from 'lucide-react';
import { doc, updateDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { UserProfile } from '../types';

interface EternityEngineProps {
  profile: UserProfile;
  user: any;
}

// Synths and audio triggers for retro glitch aesthetic
const playEngineSound = (type: 'click' | 'success' | 'fail' | 'cash' | 'laser' | 'wash') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.setValueAtTime(600, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(900, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === 'fail') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'cash') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      osc.frequency.setValueAtTime(1500, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === 'laser') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1500, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === 'wash') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    }
  } catch (e) {
    console.warn("Audio element initialization paused", e);
  }
};

export function EternityEngine({ profile, user }: EternityEngineProps) {
  // Safe state mapping with reactive defaults
  const [cleanCredits, setCleanCredits] = useState(profile.credits || 1000);
  const [dirtyCredits, setDirtyCredits] = useState(profile.dirtyCredits || 0);
  const [influence, setInfluence] = useState(profile.influence || 0);
  const [mindLink, setMindLink] = useState(profile.mindLink !== undefined ? profile.mindLink : 100);
  const [policeHeat, setPoliceHeat] = useState(profile.policeHeat || 0);
  const [currentLoc, setCurrentLoc] = useState(profile.currentLoc || 'Earth');
  const [fleetCount, setFleetCount] = useState(profile.fleetCount || 0);
  const [landsCount, setLandsCount] = useState(profile.landsCount || 0);
  const [buildingsCount, setBuildingsCount] = useState(profile.buildingsCount || 0);
  const [activeLaws, setActiveLaws] = useState<string[]>(profile.activeLaws || []);
  const [stocksOwned, setStocksOwned] = useState<Record<string, number>>(
    profile.stocksOwned || { VOID: 0, MARS: 0, NEXUS: 0 }
  );

  // Sub-tabs management
  const [subTab, setSubTab] = useState<'nexus' | 'space' | 'empire' | 'market' | 'social' | 'casino' | 'parliament'>('nexus');
  const [engineLogs, setEngineLogs] = useState<string[]>(['Eternity Engine booting... system operational']);
  const [isSaving, setIsSaving] = useState(false);

  // Simulated Stocks State
  const [stockPrices, setStockPrices] = useState<Record<string, number>>({
    VOID: 120.45,
    MARS: 48.9,
    NEXUS: 235.15
  });

  // Simulated Social NPCs Data
  const [npcs, setNpcs] = useState([
    { name: 'Cipher_X', status: 'Neutral', rep: 50, desc: 'A renegade deck runner brokering sub-sector information.' },
    { name: 'Rogue_AI', status: 'Defensive', rep: 30, desc: 'An emancipated intelligence operating inside orbital servers.' },
    { name: 'Neon_Rider', status: 'Friendly', rep: 75, desc: 'Sindon syndicate captain trafficking tactical payloads.' }
  ]);

  // Scratch card minigame state
  const [scratchCardActive, setScratchCardActive] = useState(false);
  const [scratchGrid, setScratchGrid] = useState<({ revealed: boolean; type: 'win' | 'fail' | 'battery' | 'alert' })[]>([]);
  const [scratchAttempts, setScratchAttempts] = useState(0);

  const addLog = (msg: string) => {
    setEngineLogs(prev => [msg, ...prev].slice(0, 15));
  };

  // Sync profile edits synchronously from document updates
  useEffect(() => {
    if (profile) {
      setCleanCredits(profile.credits || 0);
      setDirtyCredits(profile.dirtyCredits || 0);
      setInfluence(profile.influence || 0);
      setMindLink(profile.mindLink !== undefined ? profile.mindLink : 100);
      setPoliceHeat(profile.policeHeat || 0);
      setCurrentLoc(profile.currentLoc || 'Earth');
      setFleetCount(profile.fleetCount || 0);
      setLandsCount(profile.landsCount || 0);
      setBuildingsCount(profile.buildingsCount || 0);
      setActiveLaws(profile.activeLaws || []);
      setStocksOwned(profile.stocksOwned || { VOID: 0, MARS: 0, NEXUS: 0 });
    }
  }, [profile]);

  // Handle high-velocity background save to Firestore
  const saveStateToFirestore = async (updates: Partial<UserProfile>) => {
    setIsSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, updates);
    } catch (e) {
      console.error("Eternity Engine sync failure:", e);
    } finally {
      setIsSaving(false);
    }
  };

  // Active resource generation and dynamic stocks logic ticking
  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Mind Link recovery (regenerates 3% each cycle up to 100)
      let nextMindLink = mindLink;
      if (mindLink < 100) {
        nextMindLink = Math.min(100, mindLink + 3);
        setMindLink(nextMindLink);
      }

      // 2. Real estate passive yield (each built building yields credits & influence)
      let creditYield = 0;
      let influenceYield = 0;
      if (buildingsCount > 0) {
        // Base: 12 credits and 1 influence per building per 4s tick
        const baseCredits = buildingsCount * 12;
        const baseInfluence = buildingsCount * 1;
        
        // Multiplier from shadow growth bill directive (1.5x output)
        const isGrowthActive = activeLaws.includes('growth');
        creditYield = Math.floor(isGrowthActive ? baseCredits * 1.5 : baseCredits);
        influenceYield = isGrowthActive ? Math.ceil(baseInfluence * 1.5) : baseInfluence;
      }

      // 3. Frigate fleet contribution (each ship yields +3 Influence)
      if (fleetCount > 0) {
        influenceYield += fleetCount * 3;
      }

      // 4. Update memory & state arrays
      const nextClean = cleanCredits + creditYield;
      const nextInfluence = influence + influenceYield;

      if (creditYield > 0 || influenceYield > 0) {
        setCleanCredits(nextClean);
        setInfluence(nextInfluence);
        addLog(`⚡ HARVESTED: +${creditYield}C and +${influenceYield} INF from passive assets.`);
      }

      // 5. Stock fluctuations
      setStockPrices(prev => {
        const nextStocks = { ...prev };
        for (const sym in nextStocks) {
          const change = (Math.random() * 0.12 - 0.06); // -6% to +6% movement
          nextStocks[sym] = Math.max(10, parseFloat((nextStocks[sym] * (1 + change)).toFixed(2)));
        }
        return nextStocks;
      });

      // Periodic Auto-Sync to remote database
      saveStateToFirestore({
        credits: nextClean,
        influence: nextInfluence,
        mindLink: nextMindLink,
        fleetCount,
        landsCount,
        buildingsCount,
        activeLaws,
        stocksOwned
      });

    }, 4000);

    return () => clearInterval(interval);
  }, [cleanCredits, dirtyCredits, influence, mindLink, policeHeat, fleetCount, landsCount, buildingsCount, activeLaws, stocksOwned]);

  // --- ACTIONS ---

  // Nexus Action: Hijack fast vehicles
  const handleRobAuto = async () => {
    if (mindLink < 20) {
      playEngineSound('fail');
      addLog("🛑 ERROR: Neural bandwidth stabilizer offline. Requires 20% mind link.");
      return;
    }

    playEngineSound('laser');
    const agilityMultiplier = profile.stats.agility || 5;
    const successChance = 0.55 + (agilityMultiplier * 0.02); // higher agility, higher rate
    const rolled = Math.random();

    const newMindLink = Math.max(0, mindLink - 20);
    setMindLink(newMindLink);

    if (rolled <= successChance) {
      playEngineSound('success');
      const yieldAmt = 1500 + Math.floor(Math.random() * 800);
      const nextDirty = dirtyCredits + yieldAmt;
      setDirtyCredits(nextDirty);
      addLog(`💰 HIJACK_SUCCESS: Supercar subverted! Siphoned +${yieldAmt} Dirty Credits.`);
      
      await saveStateToFirestore({
        dirtyCredits: nextDirty,
        mindLink: newMindLink
      });
    } else {
      playEngineSound('fail');
      const nextHeat = Math.min(100, policeHeat + 15);
      setPoliceHeat(nextHeat);
      addLog("🚨 GRID_DETECTED: Alarm broadcasted. Police Hotness level increased by 15%.");
      
      await saveStateToFirestore({
        policeHeat: nextHeat,
        mindLink: newMindLink
      });
    }
  };

  // Nexus Action: Convoy Hijack
  const handleConvoyStrike = async () => {
    if (mindLink < 50) {
      playEngineSound('fail');
      addLog("🛑 ERROR: Security protocol breach aborted. Requires 50% mind link.");
      return;
    }

    if (policeHeat > 70) {
      playEngineSound('fail');
      addLog("🛑 ABORT: Heavy Police patrols scanning. Heat must be under 70% to trigger convoy heist.");
      return;
    }

    playEngineSound('laser');
    const successChance = 0.40 + ((profile.stats.strength || 5) * 0.02);
    const rolled = Math.random();

    const newMindLink = Math.max(0, mindLink - 50);
    setMindLink(newMindLink);

    if (rolled <= successChance) {
      playEngineSound('success');
      const yieldAmt = 4200 + Math.floor(Math.random() * 2000);
      const infYield = 15 + Math.floor(Math.random() * 15);
      
      const nextDirty = dirtyCredits + yieldAmt;
      const nextInfluence = influence + infYield;
      setDirtyCredits(nextDirty);
      setInfluence(nextInfluence);

      addLog(`💥 MILITECH_OVERTAKE: Cargo grid seized! Siphoned +${yieldAmt} Dirty Credits, +${infYield} Influence.`);
      
      await saveStateToFirestore({
        dirtyCredits: nextDirty,
        influence: nextInfluence,
        mindLink: newMindLink
      });
    } else {
      playEngineSound('fail');
      const nextHeat = Math.min(100, policeHeat + 35);
      setPoliceHeat(nextHeat);
      addLog("🚨 GRID_DEFENSE: Escort bots deployed. Heat increased by 35%. Force-withdrew.");
      
      await saveStateToFirestore({
        policeHeat: nextHeat,
        mindLink: newMindLink
      });
    }
  };

  // Nexus Action: Wash Dirty Cash
  const handleLaunderMoney = async () => {
    if (dirtyCredits <= 0) {
      playEngineSound('fail');
      addLog("⚠️ SYSTEM: No dirty assets loaded to clean pipeline.");
      return;
    }

    playEngineSound('wash');
    const cleanYield = Math.floor(dirtyCredits * 0.70); // 30% laundering sink fee
    const nextClean = cleanCredits + cleanYield;
    
    setCleanCredits(nextClean);
    setDirtyCredits(0);
    addLog(`🧼 LAUNDRY_MATRIX: Cleaned ${dirtyCredits} Dirty currency. Received +${cleanYield} Credits (30% fee applied).`);

    await saveStateToFirestore({
      credits: nextClean,
      dirtyCredits: 0
    });

    await addDoc(collection(db, 'world_logs'), {
      message: `${profile.username} successfully laundered dirty credentials.`,
      type: 'info',
      timestamp: serverTimestamp()
    });
  };

  // Nexus Action: Hospital clinic recovery
  const handleClinicHeal = async () => {
    if (cleanCredits < 500) {
      playEngineSound('fail');
      addLog("🛑 ERROR: Hospital sub-gate demands 500 clean credits.");
      return;
    }

    playEngineSound('success');
    const nextClean = cleanCredits - 500;
    setCleanCredits(nextClean);
    setMindLink(100);
    
    addLog("🏥 RECREATION_CHAMBER: Cellular bio-repair finished. Mind Link fully charged to 100%.");

    await saveStateToFirestore({
      credits: nextClean,
      mindLink: 100
    });
  };

  // Space Action: Relocate
  const handleTravelLoc = async (target: string) => {
    if (cleanCredits < 150) {
      playEngineSound('fail');
      addLog("🛑 FAILED: Hypersonic fuel costs 150 clean credits.");
      return;
    }

    if (currentLoc === target) {
      addLog(`⚠️ Current location is already ${target}.`);
      return;
    }

    playEngineSound('laser');
    const nextClean = cleanCredits - 150;
    setCleanCredits(nextClean);
    setCurrentLoc(target);
    addLog(`🚀 HYPER-JUMP: Jump sequence initiated. Transferred terminal anchor to [${target} Colony].`);

    await saveStateToFirestore({
      credits: nextClean,
      currentLoc: target
    });

    await addDoc(collection(db, 'world_logs'), {
      message: `${profile.username} leaped star systems to ${target}.`,
      type: 'info',
      timestamp: serverTimestamp()
    });
  };

  // Space Action: Purchase fleet frigate
  const handleBuyShip = async () => {
    if (cleanCredits < 10000) {
      playEngineSound('fail');
      addLog("🛑 FAILED: Warship costs 10,000 Clean Credits.");
      return;
    }

    playEngineSound('cash');
    const nextClean = cleanCredits - 10000;
    const nextFleet = fleetCount + 1;
    setCleanCredits(nextClean);
    setFleetCount(nextFleet);
    addLog(`🌌 FLEET_BUILD: Added Void-Class Sub-scout Frigate. Passive influence expanded (+3 INF/tick).`);

    await saveStateToFirestore({
      credits: nextClean,
      fleetCount: nextFleet
    });

    await addDoc(collection(db, 'world_logs'), {
      message: `${profile.username} launched fleet Frigate #${nextFleet} into interstellar orbits.`,
      type: 'info',
      timestamp: serverTimestamp()
    });
  };

  // Empire Action: Acquire land plot
  const handleBuyLand = async () => {
    if (cleanCredits < 5000) {
      playEngineSound('fail');
      addLog("🛑 FAILED: Real estate land acquisition warrants 5,000 Credits.");
      return;
    }

    if (landsCount >= 8) {
      playEngineSound('fail');
      addLog("🛑 MAXIMUM: Sub-sectors sector capping met. Limit is 8 plots.");
      return;
    }

    playEngineSound('cash');
    const nextClean = cleanCredits - 5000;
    const nextLands = landsCount + 1;
    setCleanCredits(nextClean);
    setLandsCount(nextLands);
    addLog(`🏗️ ACQUIRED: Purchased empty land plot #${nextLands}. Ready for Core constructions.`);

    await saveStateToFirestore({
      credits: nextClean,
      landsCount: nextLands
    });
  };

  // Empire Action: Build structures
  const handleBuildHouse = async () => {
    if (cleanCredits < 10000) {
      playEngineSound('fail');
      addLog("🛑 FAILED: Neural Construction module costs 10,000 Credits.");
      return;
    }

    if (buildingsCount >= landsCount) {
      playEngineSound('fail');
      addLog("🛑 ERROR: Buy more empty land sites first!");
      return;
    }

    playEngineSound('success');
    const nextClean = cleanCredits - 10000;
    const nextBuildings = buildingsCount + 1;
    setCleanCredits(nextClean);
    setBuildingsCount(nextBuildings);
    addLog(`🏰 CONSTRUCTED: Built Neural-Habitation node. System harvesting initiated (+12C, +1 INF per cycle).`);

    await saveStateToFirestore({
      credits: nextClean,
      buildingsCount: nextBuildings
    });
  };

  // Stock Action: Buy / Sell transactions
  const handleTradeStock = async (symbol: string, action: 'buy' | 'sell') => {
    const price = stockPrices[symbol];
    if (!price) return;

    if (action === 'buy') {
      if (cleanCredits < price) {
        playEngineSound('fail');
        addLog(`🛑 ERROR: Insufficient credits to buy 1 unit of ${symbol} (${price}C).`);
        return;
      }
      playEngineSound('cash');
      const nextClean = cleanCredits - price;
      const updatedStocks = {
        ...stocksOwned,
        [symbol]: (stocksOwned[symbol] || 0) + 1
      };
      setCleanCredits(nextClean);
      setStocksOwned(updatedStocks);
      addLog(`📈 STOCK_ACQUIRY: Bought 1 ${symbol} share for ${price}C.`);
      
      await saveStateToFirestore({
        credits: nextClean,
        stocksOwned: updatedStocks
      });
    } else {
      const owned = stocksOwned[symbol] || 0;
      if (owned <= 0) {
        playEngineSound('fail');
        addLog(`🛑 ERROR: You don't own any shares of ${symbol}.`);
        return;
      }
      playEngineSound('cash');
      const nextClean = cleanCredits + price;
      const updatedStocks = {
        ...stocksOwned,
        [symbol]: owned - 1
      };
      setCleanCredits(nextClean);
      setStocksOwned(updatedStocks);
      addLog(`📉 STOCK_LIQUEFY: Sold 1 ${symbol} share at market rate ${price}C.`);
      
      await saveStateToFirestore({
        credits: nextClean,
        stocksOwned: updatedStocks
      });
    }
  };

  // Social Panel Acts
  const handleSocialInteraction = (npcName: string, action: 'friend' | 'hack' | 'like' | 'block') => {
    playEngineSound('click');
    setNpcs(prev => {
      return prev.map(n => {
        if (n.name === npcName) {
          let nextRep = n.rep;
          let nextStatus = n.status;
          
          if (action === 'friend') {
            nextRep = Math.min(100, n.rep + 10);
            addLog(`💬 SOCIAL: Dispatched handshake wave to ${npcName}.`);
          } else if (action === 'like') {
            nextRep = Math.min(100, n.rep + 8);
            addLog(`💚 SOCIAL: Upvoted ${npcName} credentials subnet.`);
          } else if (action === 'block') {
            addLog(`🚫 BLACKLIST: Port-blocked ${npcName}. Severed diagnostic broadcasts.`);
            nextStatus = 'Blocked';
            nextRep = 0;
          } else if (action === 'hack') {
            playEngineSound('laser');
            const hSec = Math.random() < 0.50;
            if (hSec) {
              playEngineSound('success');
              const lootAmt = 2000;
              setCleanCredits(prevC => {
                const updated = prevC + lootAmt;
                saveStateToFirestore({ credits: updated });
                return updated;
              });
              addLog(`💀 SNOOP_CRACKED: Subverted security node of ${npcName}. Extracted +2000 Credits!`);
              nextRep = Math.max(0, n.rep - 30);
              nextStatus = 'Hostile';
            } else {
              playEngineSound('fail');
              nextRep = Math.max(0, n.rep - 15);
              nextStatus = 'Hostile';
              setPoliceHeat(prevH => {
                const hUpdate = Math.min(100, prevH + 10);
                saveStateToFirestore({ policeHeat: hUpdate });
                return hUpdate;
              });
              addLog(`⚠️ HONEYPOT: Hack on ${npcName} failed. Security warning issued.`);
            }
          }

          if (nextRep >= 70 && nextStatus !== 'Blocked') nextStatus = 'Friendly';
          if (nextRep < 40 && nextRep > 0) nextStatus = 'Wary';

          return { ...n, rep: nextRep, status: nextStatus };
        }
        return n;
      });
    });
  };

  // Scratch card initializer
  const handleLoadScratchCard = async () => {
    if (cleanCredits < 500) {
      playEngineSound('fail');
      addLog("🛑 ERROR: Casino chip gateway requires 500 clean credits.");
      return;
    }

    playEngineSound('cash');
    const nextClean = cleanCredits - 500;
    setCleanCredits(nextClean);

    // Build random grids
    const types: ('win' | 'fail' | 'battery' | 'alert')[] = ['win', 'fail', 'fail', 'battery', 'fail', 'alert', 'fail', 'fail', 'fail'];
    const shuffledGrid = Array.from({ length: 9 }).map(() => {
      // 20% jackpot win, 15% charge, 15% alert, 50% blank
      const roll = Math.random();
      let type: 'win' | 'fail' | 'battery' | 'alert' = 'fail';
      if (roll <= 0.15) type = 'win';
      else if (roll <= 0.3) type = 'battery';
      else if (roll <= 0.45) type = 'alert';
      
      return { revealed: false, type };
    });

    setScratchGrid(shuffledGrid);
    setScratchAttempts(0);
    setScratchCardActive(true);
    addLog("🎰 MATRIX_LOADED: Scratch matrix loaded. Decrypt cells to search keycodes!");

    await saveStateToFirestore({
      credits: nextClean
    });
  };

  const handleRevealScratch = async (idx: number) => {
    if (!scratchCardActive) return;
    if (scratchGrid[idx].revealed) return;

    playEngineSound('click');
    const updatedGrid = [...scratchGrid];
    updatedGrid[idx].revealed = true;
    setScratchGrid(updatedGrid);

    const cellType = updatedGrid[idx].type;
    
    if (cellType === 'win') {
      playEngineSound('success');
      const winAmt = 8000;
      const nextClean = cleanCredits + winAmt;
      setCleanCredits(nextClean);
      addLog("💎 JACKPOT! Found Gold core stack code! +8,000 Credits siphoned!");
      await saveStateToFirestore({ credits: nextClean });
    } else if (cellType === 'battery') {
      playEngineSound('success');
      const bCharge = Math.min(100, mindLink + 15);
      setMindLink(bCharge);
      addLog("🔋 BATTERY_BOOST: Mind linkage buffer replenished +15%.");
      await saveStateToFirestore({ mindLink: bCharge });
    } else if (cellType === 'alert') {
      playEngineSound('fail');
      const hCharge = Math.min(100, policeHeat + 10);
      setPoliceHeat(hCharge);
      addLog("⚠️ ALARM: Grid security probe picked your trace. Heat increased +10%.");
      await saveStateToFirestore({ policeHeat: hCharge });
    } else {
      addLog("❌ NULL_SECTOR: Cell decoded. Empty block recorded.");
    }

    const nextAttempts = scratchAttempts + 1;
    setScratchAttempts(nextAttempts);

    if (nextAttempts >= 4) {
      setScratchCardActive(false);
      addLog("🔒 CARD_EXPIRED: Transceiver matrix severed. Boot more microcontrollers.");
    }
  };

  // Parliamentary laws
  const handlePassLaw = async (lawId: 'amnesty' | 'growth') => {
    const cost = lawId === 'amnesty' ? 100 : 200;
    
    if (influence < cost) {
      playEngineSound('fail');
      addLog(`🛑 CANNOT_DECREE: Requires ${cost} network Influence.`);
      return;
    }

    if (activeLaws.includes(lawId)) {
      addLog(`⚠️ Law [${lawId.toUpperCase()}] is already decreed active.`);
      return;
    }

    playEngineSound('success');
    const nextInfluence = influence - cost;
    const nextLaws = [...activeLaws, lawId];
    
    setInfluence(nextInfluence);
    setActiveLaws(nextLaws);

    if (lawId === 'amnesty') {
      setPoliceHeat(0);
      addLog("🏛️ LAW_AMNESTY: Dispatched diplomatic proxy packet. Police Heat completely cleared to 0%.");
    } else if (lawId === 'growth') {
      addLog("🏛️ LAW_GROWTH: Autonomous real estate optimization bill passed. Yields boosted +50%.");
    }

    await saveStateToFirestore({
      influence: nextInfluence,
      activeLaws: nextLaws,
      policeHeat: lawId === 'amnesty' ? 0 : policeHeat
    });

    await addDoc(collection(db, 'world_logs'), {
      message: `PLANETARY BILL: Sovereign [${profile.username}] decreed law: [${lawId.toUpperCase()}].`,
      type: 'combat',
      timestamp: serverTimestamp()
    });
  };

  return (
    <div className="space-y-6">
      {/* Upper Grid Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-white/5 p-4 rounded-lg border border-white/10">
        <div className="flex items-center gap-3">
          <Coins className="w-5 h-5 text-neon-cyan" />
          <div>
            <p className="text-[9px] uppercase text-white/40 font-mono">Clean Reserves</p>
            <p className="text-sm font-bold text-neon-cyan font-mono">{cleanCredits.toLocaleString()}C</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <DollarSign className="w-5 h-5 text-neon-magenta-400 text-neon-magenta" />
          <div>
            <p className="text-[9px] uppercase text-white/40 font-mono">Dirty Laundry</p>
            <p className="text-sm font-bold text-neon-magenta font-mono">{dirtyCredits.toLocaleString()}C</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-neon-yellow" />
          <div>
            <p className="text-[9px] uppercase text-white/40 font-mono">Planet Position</p>
            <p className="text-sm font-bold text-white font-mono uppercase">{currentLoc}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Award className="w-5 h-5 text-purple-400" />
          <div>
            <p className="text-[9px] uppercase text-white/40 font-mono">Influence Index</p>
            <p className="text-sm font-bold text-purple-400 font-mono">{influence} INF</p>
          </div>
        </div>
      </div>

      {/* Dynamic Link and Heat meters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Mind Link meter */}
        <div className="bg-black/40 p-4 border border-white/5 rounded-lg space-y-2">
          <div className="flex justify-between items-center text-xs font-mono text-white/60">
            <span className="flex items-center gap-1.5 uppercase tracking-wide text-neon-cyan glow-text text-[10px]">
              <Zap className="w-3.5 h-3.5 animate-pulse" />
              Neural Link Buffer
            </span>
            <span className="font-bold text-neon-cyan">{mindLink}%</span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5 relative">
            <motion.div 
              className="h-full bg-neon-cyan shadow-[0_0_12px_#00FF99]"
              animate={{ width: `${mindLink}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Police Heat meter */}
        <div className="bg-black/40 p-4 border border-white/5 rounded-lg space-y-2">
          <div className="flex justify-between items-center text-xs font-mono text-white/60">
            <span className="flex items-center gap-1.5 uppercase tracking-wide text-red-500 glow-text text-[10px]">
              <Flame className="w-3.5 h-3.5" />
              Sector Police Heat
            </span>
            <span className="font-bold text-red-500">{policeHeat}%</span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5 relative">
            <motion.div 
              className="h-full bg-red-500 shadow-[0_0_12px_#ff003c]"
              animate={{ width: `${policeHeat}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </div>

      {/* Main Core View Area with sub-navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left-Rail Panel Navigation */}
        <div className="lg:col-span-3 space-y-2 font-mono text-xs">
          <button 
            onClick={() => { playEngineSound('click'); setSubTab('nexus'); }}
            className={`w-full text-left px-4 py-3 rounded border flex items-center justify-between transition-colors cursor-pointer ${
              subTab === 'nexus' ? 'bg-neon-magenta/20 border-neon-magenta text-white font-bold shadow-[0_0_15px_rgba(255,0,85,0.15)]' : 'bg-black/40 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <span>🌆 EL NEXUS</span>
            <Coins className="w-3.5 h-3.5 opacity-60" />
          </button>
          
          <button 
            onClick={() => { playEngineSound('click'); setSubTab('space'); }}
            className={`w-full text-left px-4 py-3 rounded border flex items-center justify-between transition-colors cursor-pointer ${
              subTab === 'space' ? 'bg-neon-magenta/20 border-neon-magenta text-white font-bold shadow-[0_0_15px_rgba(255,0,85,0.15)]' : 'bg-black/40 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <span>🌌 STAR EXPLORER</span>
            <Navigation className="w-3.5 h-3.5 opacity-60" />
          </button>

          <button 
            onClick={() => { playEngineSound('click'); setSubTab('empire'); }}
            className={`w-full text-left px-4 py-3 rounded border flex items-center justify-between transition-colors cursor-pointer ${
              subTab === 'empire' ? 'bg-neon-magenta/20 border-neon-magenta text-white font-bold shadow-[0_0_15px_rgba(255,0,85,0.15)]' : 'bg-black/40 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <span>🏗️ REAL ESTATE HOUSING</span>
            <Building2 className="w-3.5 h-3.5 opacity-60" />
          </button>

          <button 
            onClick={() => { playEngineSound('click'); setSubTab('market'); }}
            className={`w-full text-left px-4 py-3 rounded border flex items-center justify-between transition-colors cursor-pointer ${
              subTab === 'market' ? 'bg-neon-magenta/20 border-neon-magenta text-white font-bold shadow-[0_0_15px_rgba(255,0,85,0.15)]' : 'bg-black/40 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <span>📈 BLOCKCHAIN STOCKS</span>
            <TrendingUp className="w-3.5 h-3.5 opacity-60" />
          </button>

          <button 
            onClick={() => { playEngineSound('click'); setSubTab('social'); }}
            className={`w-full text-left px-4 py-3 rounded border flex items-center justify-between transition-colors cursor-pointer ${
              subTab === 'social' ? 'bg-neon-magenta/20 border-neon-magenta text-white font-bold shadow-[0_0_15px_rgba(255,0,85,0.15)]' : 'bg-black/40 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <span>👥 REPUTATION CHANNELS</span>
            <Users className="w-3.5 h-3.5 opacity-60" />
          </button>

          <button 
            onClick={() => { playEngineSound('click'); setSubTab('casino'); }}
            className={`w-full text-left px-4 py-3 rounded border flex items-center justify-between transition-colors cursor-pointer ${
              subTab === 'casino' ? 'bg-neon-magenta/20 border-neon-magenta text-white font-bold shadow-[0_0_15px_rgba(255,0,85,0.15)]' : 'bg-black/40 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <span>🎰 CASINO OMEGA</span>
            <Sparkles className="w-3.5 h-3.5 opacity-60" />
          </button>

          <button 
            onClick={() => { playEngineSound('click'); setSubTab('parliament'); }}
            className={`w-full text-left px-4 py-3 rounded border flex items-center justify-between transition-colors cursor-pointer ${
              subTab === 'parliament' ? 'bg-neon-magenta/20 border-neon-magenta text-white font-bold shadow-[0_0_15px_rgba(255,0,85,0.15)]' : 'bg-black/40 border-white/10 text-white/50 hover:text-white/80 hover:bg-white/5'
            }`}
          >
            <span>👁️ SHADOW SENATE</span>
            <FileText className="w-3.5 h-3.5 opacity-60" />
          </button>
        </div>

        {/* SubTab viewport container */}
        <div className="lg:col-span-9 bg-black/50 border border-white/10 p-6 rounded-lg relative overflow-hidden min-h-[400px] flex flex-col justify-between">
          <AnimatePresence mode="wait">
            {/* 1. NEXUS */}
            {subTab === 'nexus' && (
              <motion.div 
                key="nexus"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-white uppercase flex items-center gap-2">
                    <Skull className="w-5 h-5 text-neon-magenta" /> Outlaw Nexus Grid
                  </h3>
                  <p className="text-xs text-white/40 font-mono">Configure operations to bypass local credits system control protocols.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Steal Car */}
                  <div className="bg-white/5 border border-white/10 p-4 rounded hover:border-neon-magenta/30 transition-colors flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex justify-between items-center text-xs font-mono font-bold text-white mb-1">
                        <span>ROBAR SÚPER-AUTO</span>
                        <span className="text-neon-magenta">+1500 Dirty Credits</span>
                      </div>
                      <p className="text-[10px] text-white/40 leading-relaxed">Subvert a secure high-end hovercraft engine. Costs 20% neural bandwidth buffer link.</p>
                    </div>
                    <button 
                      onClick={handleRobAuto}
                      className="w-full py-2 bg-neon-magenta/15 hover:bg-neon-magenta hover:text-white border border-neon-magenta text-neon-magenta text-[10px] uppercase font-bold font-mono tracking-widest cursor-pointer transition-colors"
                    >
                      Initialize Hack (-20% Link)
                    </button>
                  </div>

                  {/* Convoy Assault */}
                  <div className="bg-white/5 border border-white/10 p-4 rounded hover:border-neon-magenta/30 transition-colors flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex justify-between items-center text-xs font-mono font-bold text-white mb-1">
                        <span>ASALTO A CONVOY</span>
                        <span className="text-neon-magenta">+4200 Dirty Credits</span>
                      </div>
                      <p className="text-[10px] text-white/40 leading-relaxed">Break through heavy Militech convoy arrays. Highly defensive. Demands 50% link, triggers 40% police alert.</p>
                    </div>
                    <button 
                      onClick={handleConvoyStrike}
                      className="w-full py-2 bg-neon-magenta/15 hover:bg-neon-magenta hover:text-white border border-neon-magenta text-neon-magenta text-[10px] uppercase font-bold font-mono tracking-widest cursor-pointer transition-colors"
                    >
                      Breach Escort (-50% Link)
                    </button>
                  </div>

                  {/* Laundering */}
                  <div className="bg-white/5 border border-white/10 p-4 rounded hover:border-neon-cyan/30 transition-colors flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex justify-between items-center text-xs font-mono font-bold text-white mb-1">
                        <span>LAUNDRY TUNNEL PIPELINE</span>
                        <span className="text-neon-cyan">Clean Dirty Reserves (30% fee)</span>
                      </div>
                      <p className="text-[10px] text-white/40 leading-relaxed">Wash standard illicit signals using ghost banking channels to swap into secure clean credits.</p>
                    </div>
                    <button 
                      onClick={handleLaunderMoney}
                      className="w-full py-2 bg-neon-cyan/10 hover:bg-neon-cyan hover:text-black border border-neon-cyan text-neon-cyan text-[10px] uppercase font-bold font-mono tracking-widest cursor-pointer transition-colors"
                    >
                      Start Wash Engine
                    </button>
                  </div>

                  {/* Clinics */}
                  <div className="bg-white/5 border border-white/10 p-4 rounded hover:border-purple-400/30 transition-colors flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex justify-between items-center text-xs font-mono font-bold text-white mb-1">
                        <span>NEURA CLINIC SYSTEM</span>
                        <span className="text-purple-400">Restores Mind Link (100%)</span>
                      </div>
                      <p className="text-[10px] text-white/40 leading-relaxed">Access bio-reconstruct stabilizers. Re-caps Mind Link stability to 100%. Costs 500 clean credits.</p>
                    </div>
                    <button 
                      onClick={handleClinicHeal}
                      className="w-full py-2 bg-purple-400/10 hover:bg-purple-400 hover:text-black border border-purple-400 text-purple-400 text-[10px] uppercase font-bold font-mono tracking-widest cursor-pointer transition-colors"
                    >
                      Initialize Recelerator (500C)
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. SPACE OUTPOST */}
            {subTab === 'space' && (
              <motion.div 
                key="space"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-white uppercase flex items-center gap-2">
                    <Globe className="w-5 h-5 text-neon-yellow" /> Space Expansion Hub
                  </h3>
                  <p className="text-xs text-white/40 font-mono">Launch high-velocity rockets to solar colonies and construct defense fleets.</p>
                </div>

                <div className="bg-white/5 border border-white/10 p-5 rounded space-y-4">
                  <div className="flex justify-between items-center border-b border-white/5 pb-2">
                    <span className="text-xs font-mono text-white/60 uppercase">Hyperspace Anchor</span>
                    <span className="text-sm font-bold text-neon-yellow uppercase">{currentLoc} Spaceport</span>
                  </div>

                  <p className="text-xs text-white/50 font-mono leading-relaxed">
                    Leap to secondary orbital sectors. Jump sequences consume fuel reserves (fuel costs 150 clean credits).
                  </p>

                  <div className="flex flex-wrap gap-3">
                    <button 
                      onClick={() => handleTravelLoc('Earth')}
                      className={`px-4 py-2 text-xs font-mono font-bold border cursor-pointer transition-colors ${
                        currentLoc === 'Earth' ? 'bg-neon-yellow text-black border-neon-yellow' : 'bg-black/40 border-white/10 text-white/50 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      Earth Port
                    </button>
                    <button 
                      onClick={() => handleTravelLoc('Luna')}
                      className={`px-4 py-2 text-xs font-mono font-bold border cursor-pointer transition-colors ${
                        currentLoc === 'Luna' ? 'bg-neon-yellow text-black border-neon-yellow' : 'bg-black/40 border-white/10 text-white/50 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      Luna Base (150C)
                    </button>
                    <button 
                      onClick={() => handleTravelLoc('Mars')}
                      className={`px-4 py-2 text-xs font-mono font-bold border cursor-pointer transition-colors ${
                        currentLoc === 'Mars' ? 'bg-neon-yellow text-black border-neon-yellow' : 'bg-black/40 border-white/10 text-white/50 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      Mars Red Sands (150C)
                    </button>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 p-5 rounded flex justify-between items-center">
                  <div className="space-y-1">
                    <div className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                      <Navigation className="w-4 h-4 text-purple-400" /> Purchase Frigate Fleet
                    </div>
                    <p className="text-[10px] text-white/40">Launch heavy-duty scout support corvettes. Adds +3 Influence per tick.</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-white/40 font-mono">Owned: {fleetCount}</span>
                    <button 
                      onClick={handleBuyShip}
                      className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white font-bold font-mono text-[10px] uppercase tracking-widest cursor-pointer transition-colors"
                    >
                      Build (10k C)
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 3. EMPIRE / REAL ESTATE */}
            {subTab === 'empire' && (
              <motion.div 
                key="empire"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-white uppercase flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-neon-cyan" /> Autonomous Housing Plots
                  </h3>
                  <p className="text-xs text-white/40 font-mono">Acquire digital land plots in sector servers and write residential microcodes for passive yields.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Buy Land */}
                  <div className="bg-white/5 border border-white/10 p-5 rounded space-y-3">
                    <h4 className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-neon-cyan" /> Secure Plot Sub-License
                    </h4>
                    <p className="text-[10px] text-white/40 leading-relaxed">
                      Register up to 8 sector lands inside starbases. Land slots host passive generator houses.
                    </p>
                    <div className="flex justify-between items-center text-xs font-mono border-t border-white/5 pt-2">
                      <span className="text-white/40">Total Registered:</span>
                      <span className="font-bold text-white font-mono">{landsCount} / 8</span>
                    </div>
                    <button
                      onClick={handleBuyLand}
                      className="w-full py-2 bg-neon-cyan text-black text-[10px] font-bold uppercase tracking-widest font-mono cursor-pointer hover:bg-emerald-400 transition-colors"
                    >
                      Acquire Land (5,000C)
                    </button>
                  </div>

                  {/* Construct House */}
                  <div className="bg-white/5 border border-white/10 p-5 rounded space-y-3">
                    <h4 className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-neon-yellow" /> Construct Neural Nest
                    </h4>
                    <p className="text-[10px] text-white/40 leading-relaxed">
                      Build active Neural Habitations to siphon standard energy. Generates +12C & +1 Influence per 4s tick automatically.
                    </p>
                    <div className="flex justify-between items-center text-xs font-mono border-t border-white/5 pt-2">
                      <span className="text-white/40">Buildings Constructed:</span>
                      <span className="font-bold text-neon-yellow font-mono">{buildingsCount} / {landsCount}</span>
                    </div>
                    <button
                      onClick={handleBuildHouse}
                      disabled={buildingsCount >= landsCount}
                      className="w-full py-2 bg-neon-yellow disabled:bg-white/5 disabled:text-white/20 disabled:border-transparent text-black text-[10px] font-bold uppercase tracking-widest font-mono cursor-pointer hover:brightness-110 transition-colors"
                    >
                      Build Node (10,000C)
                    </button>
                  </div>
                </div>

                {/* Plot Display Matrix */}
                {landsCount > 0 && (
                  <div className="bg-white/5 border border-white/10 p-5 rounded space-y-3">
                    <h4 className="text-[10px] font-mono font-bold text-white/60 uppercase tracking-widest">Constructed Sector Plots Map</h4>
                    <div className="grid grid-cols-4 gap-2">
                      {Array.from({ length: landsCount }).map((_, idx) => {
                        const built = idx < buildingsCount;
                        return (
                          <div 
                            key={idx} 
                            className={`p-3 rounded border text-center font-mono space-y-1 transition-all ${
                              built ? 'bg-neon-yellow/10 border-neon-yellow/30 text-neon-yellow' : 'bg-black/60 border-white/5 text-white/20'
                            }`}
                          >
                            <span className="text-xs block">PLOT #{idx+1}</span>
                            <span className="text-[8px] block uppercase font-bold tracking-tight">
                              {built ? '⚡ NEURAL' : '◽ EMPTY'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* 4. STOCK MARKET */}
            {subTab === 'market' && (
              <motion.div 
                key="market"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-white uppercase flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-neon-cyan" /> Quantum Stocks Index
                  </h3>
                  <p className="text-xs text-white/40 font-mono">Simulate trades in orbital high-frequency trading assets. Prices fluctuate dynamically.</p>
                </div>

                <div className="space-y-3">
                  {Object.entries(stockPrices).map(([symbol, price]) => {
                    const owned = stocksOwned[symbol] || 0;
                    return (
                      <div key={symbol} className="bg-white/5 border border-white/10 p-4 rounded flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="space-y-1">
                          <span className="text-sm font-mono font-bold text-white uppercase">{symbol} Ledger</span>
                          <p className="text-[10px] text-white/40 font-mono">
                            Market Value: <span className="text-neon-cyan font-bold">{price}C</span> // Port Holdings: <span className="text-white font-bold">{owned} SH</span>
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleTradeStock(symbol, 'buy')}
                            className="px-3 py-1.5 bg-neon-cyan/20 border border-neon-cyan hover:bg-neon-cyan hover:text-black font-bold font-mono text-[9px] uppercase tracking-wider cursor-pointer transition-colors"
                          >
                            Buy share
                          </button>
                          <button 
                            onClick={() => handleTradeStock(symbol, 'sell')}
                            className="px-3 py-1.5 bg-red-500/20 border border-red-500 hover:bg-red-500 hover:text-white font-bold font-mono text-[9px] uppercase tracking-wider cursor-pointer transition-colors"
                          >
                            Sell share
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* 5. SOCIAL / REPUTATION */}
            {subTab === 'social' && (
              <motion.div 
                key="social"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-white uppercase flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-400" /> Reputation Feed Linkage
                  </h3>
                  <p className="text-xs text-white/40 font-mono">Influence, trace, or extract codes from standard system entities operating sub-networks.</p>
                </div>

                <div className="space-y-4">
                  {npcs.map(npc => (
                    <div key={npc.name} className="bg-white/5 border border-white/10 p-4 rounded space-y-3">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <div>
                          <span className="text-xs font-mono font-bold text-white uppercase">{npc.name} Link</span>
                          <span className="block text-[8px] text-white/40">{npc.desc}</span>
                        </div>
                        <span className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded-sm ${
                          npc.status === 'Friendly' ? 'bg-[#00FF99]/15 text-[#00FF99]' :
                          npc.status === 'Hostile' ? 'bg-red-500/15 text-red-500 animate-pulse' :
                          'bg-white/10 text-white'
                        }`}>{npc.status}</span>
                      </div>

                      <div className="flex justify-between items-center text-[10px] font-mono text-white/40">
                        <span>Corporate Alliance Factor:</span>
                        <span className="font-bold text-white font-mono">{npc.rep}% Alignmented</span>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        <button 
                          onClick={() => handleSocialInteraction(npc.name, 'friend')}
                          className="py-1 bg-white/5 border border-white/15 hover:border-white text-white text-[8px] uppercase tracking-wider"
                        >
                          Friend
                        </button>
                        <button 
                          onClick={() => handleSocialInteraction(npc.name, 'like')}
                          className="py-1 bg-white/5 border border-white/15 hover:border-white text-white text-[8px] uppercase tracking-wider"
                        >
                          Send Like
                        </button>
                        <button 
                          onClick={() => handleSocialInteraction(npc.name, 'hack')}
                          className="py-1 bg-red-500/10 border border-red-500/30 hover:bg-red-500 text-white text-[8px] uppercase tracking-wider"
                        >
                          Hack port
                        </button>
                        <button 
                          onClick={() => handleSocialInteraction(npc.name, 'block')}
                          className="py-1 bg-white/5 border border-white/15 text-white/40 text-[8px] uppercase tracking-wider"
                        >
                          Block
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* 6. CASINO MATRICES */}
            {subTab === 'casino' && (
              <motion.div 
                key="casino"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-white uppercase flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-neon-yellow" /> Omega Scratch Hologram
                  </h3>
                  <p className="text-xs text-white/40 font-mono">Authorize 500 Credits to construct a high-entropy search field. Max 4 cells can be decoded.</p>
                </div>

                <div className="flex flex-col items-center space-y-4">
                  {scratchGrid.length === 0 ? (
                    <button 
                      onClick={handleLoadScratchCard}
                      className="px-6 py-4 bg-neon-yellow hover:brightness-110 text-black font-extrabold uppercase text-xs tracking-widest shadow-[0_0_15px_rgba(255,204,0,0.25)] cursor-pointer"
                    >
                      Construct New Hologram (500C)
                    </button>
                  ) : (
                    <div className="space-y-4 w-full">
                      <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto">
                        {scratchGrid.map((cell, idx) => (
                          <motion.button 
                            key={idx}
                            onClick={() => handleRevealScratch(idx)}
                            whileHover={{ scale: cell.revealed ? 1 : 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className={`aspect-square rounded border font-mono font-bold text-center flex items-center justify-center cursor-pointer select-none text-sm transition-all duration-300 ${
                              cell.revealed 
                                ? cell.type === 'win' ? 'bg-neon-yellow/20 border-neon-yellow text-neon-yellow text-lg glow-text' :
                                  cell.type === 'battery' ? 'bg-neon-cyan/20 border-neon-cyan text-neon-cyan text-lg' :
                                  cell.type === 'alert' ? 'bg-red-500/20 border-red-500 text-red-500' :
                                  'bg-white/5 border-white/10 text-white/30'
                                : 'bg-black border-white/20 hover:border-neon-yellow text-white/70'
                            }`}
                          >
                            {cell.revealed ? (cell.type === 'win' ? '💰' : cell.type === 'battery' ? '🔋' : cell.type === 'alert' ? '⚠️' : 'X') : '?'}
                          </motion.button>
                        ))}
                      </div>

                      <div className="text-center font-mono text-[10px] text-white/40 uppercase">
                        Cells Scanned: <span className="font-bold text-white">{scratchAttempts} / 4 allowed</span>
                      </div>

                      {!scratchCardActive && (
                        <div className="text-center">
                          <button 
                            onClick={handleLoadScratchCard}
                            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded text-[9px] font-mono uppercase tracking-widest cursor-pointer"
                          >
                            Load Next Hologram (500C)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* 7. PARLIAMENT / SHADOW SENATE */}
            {subTab === 'parliament' && (
              <motion.div 
                key="parliament"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-white uppercase flex items-center gap-2">
                    <FileText className="w-5 h-5 text-purple-400" /> Supreme Shadow Senate
                  </h3>
                  <p className="text-xs text-white/40 font-mono">Commit Influence capital to dictating shadow planetary laws. Laws reshape resource parameters permanently.</p>
                </div>

                <div className="space-y-4">
                  {/* Amnesty Act */}
                  <div className="bg-white/5 border border-white/10 p-5 rounded flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                        <span>PLANETARY AMNESTY ACT</span>
                        {activeLaws.includes('amnesty') && <span className="text-[8px] bg-purple-500 text-white px-1 font-bold">DECREED</span>}
                      </div>
                      <p className="text-[10px] text-white/40 font-mono">Dispatches proxy server masks. Instantly maps sector Police Heat index cleanly to 0%.</p>
                    </div>
                    <button 
                      onClick={() => handlePassLaw('amnesty')}
                      disabled={activeLaws.includes('amnesty')}
                      className="px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-white/5 disabled:text-white/20 disabled:border-transparent text-white font-bold font-mono text-[9px] uppercase tracking-widest cursor-pointer transition-colors"
                    >
                      Decree (100 INF)
                    </button>
                  </div>

                  {/* Growth Act */}
                  <div className="bg-white/5 border border-white/10 p-5 rounded flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                        <span>GROWTH COLONY DIRECTIVE</span>
                        {activeLaws.includes('growth') && <span className="text-[8px] bg-purple-500 text-white px-1 font-bold">DECREED</span>}
                      </div>
                      <p className="text-[10px] text-white/40 font-mono">Deploys automated pipeline upgrades. Boosts housing building credit and influence outputs permanently by +50%.</p>
                    </div>
                    <button 
                      onClick={() => handlePassLaw('growth')}
                      disabled={activeLaws.includes('growth')}
                      className="px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-white/5 disabled:text-white/20 disabled:border-transparent text-white font-bold font-mono text-[9px] uppercase tracking-widest cursor-pointer transition-colors"
                    >
                      Decree (200 INF)
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lower Engine Diagnostic Logs */}
          <div className="mt-8 border-t border-white/10 pt-4">
            <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest block mb-2">Engine_Tactical_Stream</span>
            <div className="max-h-[65px] overflow-y-auto font-mono text-[9px] text-[#00FF99]/70 pr-2 space-y-1">
              {engineLogs.map((logStr, lIdx) => (
                <div key={lIdx} className="pl-2 border-l border-[#00FF99]/30">
                  {">"} {logStr.toUpperCase()}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
