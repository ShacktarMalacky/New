import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, Shield, Terminal as TerminalIcon, Cpu, AlertTriangle, Lock, Unlock, Database, RefreshCw, Zap } from 'lucide-react';
import { doc, setDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { UserProfile } from '../types';

interface HackingConsoleProps {
  profile: UserProfile;
  user: any;
}

const SECURITY_TIERS = [
  { id: 'tier1', name: 'Local Bodega Node', difficulty: 'EASY', baseReward: 40, xpReward: 10, timeLimit: 25, penalty: 10, seqLength: 2 },
  { id: 'tier2', name: 'Sindon Pharmacy Databank', difficulty: 'MEDIUM', baseReward: 120, xpReward: 25, timeLimit: 20, penalty: 30, seqLength: 3 },
  { id: 'tier3', name: 'HyperCorp Mainframe Sector 7', difficulty: 'SEVERE', baseReward: 350, xpReward: 80, timeLimit: 15, penalty: 100, seqLength: 4 }
];

const HEX_POOL = ['00', '1F', '4B', '7C', 'A2', 'C5', 'D9', 'FF', '3A', 'E8', '6D', 'B7', '9E', '2C', '4F', 'B3', '84', 'A1', '0C', 'D5'];

// Browser synthesizer sounds using Web Audio API
const triggerSynthSound = (type: 'success' | 'fail' | 'click' | 'alert') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1000, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'success') {
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };
      playTone(523.25, ctx.currentTime, 0.12);
      playTone(659.25, ctx.currentTime + 0.08, 0.12);
      playTone(783.99, ctx.currentTime + 0.16, 0.12);
      playTone(1046.50, ctx.currentTime + 0.24, 0.25);
    } else if (type === 'fail') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'alert') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, ctx.currentTime);
      osc.frequency.setValueAtTime(320, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (e) {
    console.warn('Audio Context is blocked', e);
  }
};

export function HackingConsole({ profile, user }: HackingConsoleProps) {
  const [selectedTier, setSelectedTier] = useState<typeof SECURITY_TIERS[0] | null>(null);
  const [gameState, setGameState] = useState<'idle' | 'breaching' | 'success' | 'failure'>('idle');
  const [traceTimer, setTraceTimer] = useState(0);
  const [grid, setGrid] = useState<string[]>([]);
  const [targetSequence, setTargetSequence] = useState<string[]>([]);
  const [currentProgressIndex, setCurrentProgressIndex] = useState(0);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [lootCredits, setLootCredits] = useState(0);

  // Stats modifying calculations
  const bonusTimeFromHacking = profile.stats.hacking * 0.5;

  const pushLog = (msg: string) => {
    setTerminalLogs(prev => [...prev.slice(-8), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const startBreach = (tier: typeof SECURITY_TIERS[0]) => {
    triggerSynthSound('click');
    setSelectedTier(tier);
    setGameState('breaching');
    setTraceTimer(tier.timeLimit + Math.floor(bonusTimeFromHacking));
    setCurrentProgressIndex(0);
    setTerminalLogs([]);

    // Generate puzzle grid (16 hex items)
    const newGrid: string[] = [];
    for (let i = 0; i < 16; i++) {
      const idx = Math.floor(Math.random() * HEX_POOL.length);
      newGrid.push(HEX_POOL[idx]);
    }
    setGrid(newGrid);

    // Create target sequence from grid values to make it solvable
    const sequence: string[] = [];
    const usedIndices = new Set<number>();
    while (sequence.length < tier.seqLength) {
      const randIdx = Math.floor(Math.random() * 16);
      if (!usedIndices.has(randIdx)) {
        sequence.push(newGrid[randIdx]);
        usedIndices.add(randIdx);
      }
    }
    setTargetSequence(sequence);

    pushLog(`BREACH_DAEMON started: Target nodes identified.`);
    pushLog(`Injecting proxy addresses...`);
    pushLog(`IDS Firewall detected. Bypassing port rules...`);
  };

  // Puzzle timer countdown loop
  useEffect(() => {
    if (gameState !== 'breaching' || traceTimer <= 0) {
      if (gameState === 'breaching' && traceTimer <= 0) {
        handleFailure();
      }
      return;
    }

    const interval = setInterval(() => {
      setTraceTimer(p => p - 1);
      if (traceTimer === 5) {
        triggerSynthSound('alert');
        pushLog('ALERT: Anti-breach tracer close to signal match!');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, traceTimer]);

  const handleHexClick = (hexValue: string, index: number) => {
    if (gameState !== 'breaching') return;
    triggerSynthSound('click');

    const expected = targetSequence[currentProgressIndex];
    if (hexValue === expected) {
      const nextIndex = currentProgressIndex + 1;
      setCurrentProgressIndex(nextIndex);
      pushLog(`Node index matched: ${hexValue} -> SYN_STABLE`);

      if (nextIndex === targetSequence.length) {
        handleSuccess();
      }
    } else {
      // Penalty for mismatch
      setTraceTimer(prev => Math.max(1, prev - 3));
      pushLog(`MISMATCH KEY: ${hexValue}! Anti-trace router trace speed increased!`);
      triggerSynthSound('fail');
    }
  };

  const handleSuccess = async () => {
    if (!selectedTier || !profile) return;
    setGameState('success');
    triggerSynthSound('success');

    // Hacking level bonus credits + multiplier
    const randMultiplier = 0.8 + Math.random() * 0.4; // 80% to 120%
    const levelModifier = 1 + (profile.stats.hacking / 100);
    const earnedCredits = Math.floor(selectedTier.baseReward * randMultiplier * levelModifier);
    setLootCredits(earnedCredits);

    const userRef = doc(db, 'users', user.uid);
    try {
      // Increment stats and experience
      const newExp = profile.experience + selectedTier.xpReward;
      let newLevel = profile.level;
      if (newExp >= newLevel * 100) {
        newLevel += 1;
        pushLog(`SYSTEM RECONSTRUCTION COMPLETE: Neural level improved to ${newLevel}!`);
      }

      await setDoc(userRef, {
        credits: profile.credits + earnedCredits,
        experience: newExp,
        level: newLevel,
        hackingSuccesses: (profile.hackingSuccesses || 0) + 1
      }, { merge: true });

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} breached [${selectedTier.name}] for ${earnedCredits} credits.`,
        type: 'hacking',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'update', `users/${user.uid}`);
    }
  };

  const handleFailure = async () => {
    if (!selectedTier || !profile) return;
    setGameState('failure');
    triggerSynthSound('fail');

    // Penalize some credits due to alarm trigger!
    const fine = Math.min(profile.credits, selectedTier.penalty);

    const userRef = doc(db, 'users', user.uid);
    try {
      await setDoc(userRef, {
        credits: profile.credits - fine
      }, { merge: true });

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} triggered an alarm hacking [${selectedTier.name}] and was fined ${fine}C.`,
        type: 'alert',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'update', `users/${user.uid}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-white/20 text-[10px] uppercase tracking-widest border-b border-white/5 pb-2">
        Terminal_Breach_Decryption :: active_nodes
      </div>

      <AnimatePresence mode="wait">
        {gameState === 'idle' && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="bg-white/5 border border-white/10 p-6 rounded-lg backdrop-blur-md flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="space-y-2">
                <h3 className="text-xl font-bold tracking-widest text-neon-magenta flex items-center gap-2">
                  <Brain className="w-5 h-5 animate-pulse" />
                  Neural_Breach.exe
                </h3>
                <p className="text-xs text-white/40 max-w-xl">
                  Connect to local and corporate databases to decrypt security chains. Success awards major credits and experience based on neural agility and decryption abilities.
                </p>
              </div>
              <div className="flex flex-col items-end text-xs font-mono text-white/50">
                <span>Hacking Buff: +{bonusTimeFromHacking}s duration</span>
                <span>Signal Strength: 100%</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SECURITY_TIERS.map(tier => (
                <div
                  key={tier.id}
                  className="bg-black/40 border border-white/10 p-5 rounded-lg flex flex-col justify-between h-56 hover:border-neon-magenta/50 transition-all group"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className={`text-[8px] font-bold px-2 py-0.5 rounded-sm tracking-widest ${
                        tier.difficulty === 'EASY' ? 'bg-[#00FF99]/10 border border-[#00FF99]/30 text-[#00FF99]' :
                        tier.difficulty === 'MEDIUM' ? 'bg-yellow-500/10 border border-yellow-500/30 text-yellow-500' :
                        'bg-red-500/10 border border-red-500/30 text-red-500'
                      }`}>
                        {tier.difficulty}
                      </span>
                      <span className="text-[10px] text-white/30 font-mono">Limit: {tier.timeLimit}s</span>
                    </div>
                    <h4 className="text-xs font-bold text-white uppercase group-hover:text-neon-magenta transition-colors">{tier.name}</h4>
                    <span className="text-[10px] text-white/40 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-white/20" /> Sequence length: {tier.seqLength} keys
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono border-t border-white/5 pt-3">
                      <div>
                        <span className="text-white/20">Loot Est:</span>
                        <p className="text-neon-yellow">{tier.baseReward}C - {Math.floor(tier.baseReward * 1.5)}C</p>
                      </div>
                      <div>
                        <span className="text-white/20">XP Reward:</span>
                        <p className="text-neon-cyan">+{tier.xpReward} XP</p>
                      </div>
                    </div>

                    <button
                      onClick={() => startBreach(tier)}
                      className="w-full py-2 bg-neon-magenta/20 border border-neon-magenta/40 hover:bg-neon-magenta text-white font-bold uppercase text-[9px] tracking-widest transition-all"
                    >
                      Bypass Firewalls
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {gameState === 'breaching' && selectedTier && (
          <motion.div
            key="breaching"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Decryption Screen */}
            <div className="lg:col-span-8 bg-black/60 border border-white/10 p-6 rounded-lg flex flex-col justify-between min-h-[400px]">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <span className="text-[9px] text-white/40 uppercase tracking-widest">Active_Target</span>
                  <h4 className="text-xs font-bold text-neon-magenta">{selectedTier.name}</h4>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-white/40 uppercase tracking-widest block">Signal Trace Timer</span>
                  <span className={`text-xl font-mono font-bold ${traceTimer <= 5 ? 'text-red-500 animate-pulse' : 'text-neon-yellow'}`}>
                    {traceTimer}s
                  </span>
                </div>
              </div>

              {/* Target Combo */}
              <div className="my-6 p-4 bg-white/5 border border-white/5 rounded flex flex-col items-center justify-center gap-2">
                <span className="text-[9px] text-white/30 uppercase tracking-widest">Target Code Injection Sequence</span>
                <div className="flex items-center gap-3">
                  {targetSequence.map((val, idx) => {
                    const isMatched = idx < currentProgressIndex;
                    const isActive = idx === currentProgressIndex;
                    return (
                      <div
                        key={idx}
                        className={`w-14 h-14 border rounded flex items-center justify-center font-mono text-base font-bold transition-all ${
                          isMatched ? 'bg-[#00FF99]/10 border-[#00FF99] text-[#00FF99] shadow-[0_0_12px_rgba(0,255,153,0.2)]' :
                          isActive ? 'bg-neon-magenta/20 border-neon-magenta text-white animate-pulse' :
                          'bg-black/50 border-white/10 text-white/30'
                        }`}
                      >
                        {val}
                      </div>
                    );
                   })}
                </div>
              </div>

              {/* Decryption Grid */}
              <div className="grid grid-cols-4 gap-3 max-w-md mx-auto w-full my-4">
                {grid.map((hex, idx) => (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    key={idx}
                    onClick={() => handleHexClick(hex, idx)}
                    className="h-14 bg-black/80 border border-white/10 hover:border-white/40 transition-colors rounded font-mono text-sm font-bold text-white hover:text-[#00FF99] relative flex items-center justify-center overflow-hidden"
                  >
                    {hex}
                  </motion.button>
                ))}
              </div>

              <div className="border-t border-white/5 pt-4 flex justify-between text-[10px] font-mono text-white/40 uppercase">
                <span>ICE Severity: Medium</span>
                <span>Click the target values in sequence before trace integrity expires.</span>
              </div>
            </div>

            {/* Diagnostic Console Logs */}
            <div className="lg:col-span-4 bg-black border border-white/10 p-5 rounded-lg flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[10px] font-bold text-white/40 uppercase tracking-widest border-b border-white/10 pb-2">
                  <TerminalIcon className="w-4 h-4 text-neon-magenta" />
                  Signal_Diagnostics
                </div>
                <div className="space-y-2 h-[260px] overflow-y-auto font-mono text-[10px] text-white/60 select-text">
                  {terminalLogs.map((log, lIdx) => (
                    <div key={lIdx} className="leading-relaxed border-l-2 border-white/5 pl-2">
                      {log}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleFailure}
                className="w-full py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500 text-red-500 uppercase font-mono text-[9px] tracking-widest transition-all font-bold"
              >
                Abort Handshake (Trace Penalty)
              </button>
            </div>
          </motion.div>
        )}

        {/* Success Visual */}
        {gameState === 'success' && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-md mx-auto bg-black/80 border border-[#00FF99] p-8 text-center space-y-6 rounded-lg shadow-[0_0_50px_rgba(0,128,64,0.1)] my-12"
          >
            <div className="w-20 h-20 rounded-full border border-[#00FF99] mx-auto flex items-center justify-center shadow-[0_0_20px_rgba(0,255,153,0.2)] bg-[#00FF99]/10">
              <Unlock className="w-10 h-10 text-[#00FF99]" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-bold tracking-[0.2em] text-[#00FF99] uppercase">Breach_Success</h3>
              <p className="text-[10px] text-white/40 uppercase tracking-widest font-mono">Decrypted sector payload transferred</p>
            </div>

            <div className="bg-white/5 border border-white/10 p-4 rounded text-left font-mono space-y-2 max-w-xs mx-auto">
              <div className="flex justify-between text-xs">
                <span className="text-white/40">Target Faction:</span>
                <span className="text-white">{selectedTier?.name}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-white/40">Credits Harvested:</span>
                <span className="text-neon-yellow font-bold">+{lootCredits}C</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-white/40">Experience Gained:</span>
                <span className="text-neon-cyan font-bold">+{selectedTier?.xpReward} XP</span>
              </div>
            </div>

            <button
              onClick={() => setGameState('idle')}
              className="px-8 py-3 bg-[#00FF99] hover:bg-[#00FF99]/85 text-black font-extrabold uppercase font-mono text-[10px] tracking-widest transition-all"
            >
              Exfiltrate Node
            </button>
          </motion.div>
        )}

        {/* Failure Visual */}
        {gameState === 'failure' && (
          <motion.div
            key="failure"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-md mx-auto bg-black/80 border border-red-500 p-8 text-center space-y-6 rounded-lg shadow-[0_0_50px_rgba(255,0,0,0.1)] my-12"
          >
            <div className="w-20 h-20 rounded-full border border-red-500 mx-auto flex items-center justify-center shadow-[0_0_20px_rgba(255,0,0,0.2)] bg-red-500/10">
              <AlertTriangle className="w-10 h-10 text-red-500" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-bold tracking-[0.2em] text-red-500 uppercase">Trace_Detected</h3>
              <p className="text-[10px] text-white/40 uppercase tracking-widest font-mono">Anti-Breach defense deployed</p>
            </div>

            <div className="bg-white/5 border border-white/5 p-4 rounded text-left font-mono space-y-2 max-w-xs mx-auto">
              <div className="flex justify-between text-xs text-red-500">
                <span>ALERT: Signal source traced.</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-white/40">Security fine imposed:</span>
                <span className="text-red-500 font-bold">-{selectedTier?.penalty}C</span>
              </div>
            </div>

            <button
              onClick={() => setGameState('idle')}
              className="px-8 py-3 bg-red-500 text-white hover:bg-red-500/85 font-extrabold uppercase font-mono text-[10px] tracking-widest transition-all"
            >
              Purge Trace Core
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
