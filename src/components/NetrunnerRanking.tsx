import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Terminal as TerminalIcon, Cpu, Skull, Crown, Binary, Trophy, ShieldAlert, Award, RefreshCw } from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { UserProfile } from '../types';

interface NetrunnerRankingProps {
  currentProfile: UserProfile;
}

const triggerSynthSound = (type: 'beep' | 'success' | 'click' | 'rank') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1000, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(500, ctx.currentTime);
      osc.frequency.setValueAtTime(800, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'rank') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.setValueAtTime(450, ctx.currentTime + 0.085);
      osc.frequency.setValueAtTime(600, ctx.currentTime + 0.17);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (e) {
    console.warn('Synth sound blocked:', e);
  }
};

export function NetrunnerRanking({ currentProfile }: NetrunnerRankingProps) {
  const [rankings, setRankings] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const usersRef = collection(db, 'users');
    // Order by hackingSuccesses in descending order, limit to top 10
    const q = query(usersRef, orderBy('hackingSuccesses', 'desc'), limit(10));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs: UserProfile[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        // Only include players who have run at least one successful hack
        if (data.hackingSuccesses && data.hackingSuccesses > 0) {
          docs.push({ uid: docSnap.id, ...data } as UserProfile);
        }
      });
      setRankings(docs);
      setLoading(false);
      setErrorMsg(null);
    }, (error) => {
      setLoading(false);
      const isPermissionErr = error.message.includes('permission') || error.message.includes('Missing or insufficient');
      if (isPermissionErr) {
        setErrorMsg('SECURE_SOCKET_DENIED: List permission is restricted. Check firestore.rules.');
      } else {
        setErrorMsg(error.message);
      }
      try {
        handleFirestoreError(error, 'list', 'users');
      } catch (err) {
        console.error('Handled netrunner list error', err);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleRankClick = (index: number) => {
    if (index === 0) {
      triggerSynthSound('rank');
    } else {
      triggerSynthSound('click');
    }
  };

  return (
    <div className="bg-black/40 border border-white/10 rounded-lg p-6 space-y-6 relative overflow-hidden backdrop-blur-md">
      {/* Glitch Tech Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-4 gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Binary className="w-5 h-5 text-neon-cyan animate-pulse animate-duration-1000" />
            <h3 className="text-lg font-bold tracking-widest text-[#00FF99] uppercase font-sans">
              NETRUNNER_RANKINGS // LOG
            </h3>
          </div>
          <p className="text-xs text-white/40 font-mono">
            Direct telemetry feed from the corporate core. Verified decryption success telemetry.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-white/50 bg-[#00FF99]/10 border border-[#00FF99]/20 px-3 py-1.5 rounded">
          <Trophy className="w-3.5 h-3.5 text-neon-yellow animate-bounce" />
          <span>TOP 10 OPERATIVES</span>
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-12 space-y-3 font-mono text-xs text-white/40">
          <RefreshCw className="w-6 h-6 animate-spin text-neon-cyan" />
          <span>TUNING SIGNAL RECEPTORS...</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 p-4 rounded text-red-500 font-mono text-xs flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold uppercase mb-1">DECRYPTION_EXCEPTION</p>
            <p className="text-[10px] opacity-85 leading-relaxed">{errorMsg}</p>
            <p className="text-[9px] text-[#00ff99] mt-2">
              (Database rules must be deployed via security-spec updates to permit ranking queries)
            </p>
          </div>
        </div>
      )}

      {!loading && !errorMsg && rankings.length === 0 && (
        <div className="flex flex-col items-center justify-center p-8 border border-dashed border-white/10 rounded bg-white/5 space-y-3 font-mono text-center">
          <Skull className="w-8 h-8 text-white/20" />
          <div className="space-y-1">
            <span className="text-xs text-white/60 block">NO NETRUNNERS REGISTERED</span>
            <p className="text-[10px] text-white/40 max-w-sm leading-relaxed">
              Sub-grid is silent. Run and successfully resolve decryption nodes inside matching firewalls to initialize list data.
            </p>
          </div>
        </div>
      )}

      {!loading && !errorMsg && rankings.length > 0 && (
        <div className="space-y-2">
          {rankings.map((operative, index) => {
            const isSelf = operative.uid === currentProfile.uid;
            const rankNum = index + 1;
            
            return (
              <motion.div
                whileHover={{ scale: 1.01, x: 2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handleRankClick(index)}
                key={operative.uid}
                className={`p-3 border rounded transition-colors flex items-center justify-between font-mono text-xs cursor-pointer ${
                  isSelf 
                    ? 'bg-neon-cyan/15 border-neon-cyan text-white shadow-[0_0_15px_rgba(0,255,153,0.1)]' 
                    : 'bg-black/60 border-white/5 hover:border-white/20 hover:bg-white/5 text-white/75'
                }`}
              >
                <div className="flex items-center gap-4">
                  {/* Rank Display badge */}
                  <div className="w-8 h-8 rounded flex items-center justify-center font-bold relative group">
                    {rankNum === 1 ? (
                      <div className="text-neon-yellow flex flex-col items-center">
                        <Crown className="w-4 h-4" />
                        <span className="text-[8px] tracking-tight">1ST</span>
                      </div>
                    ) : rankNum === 2 ? (
                      <div className="text-gray-300 flex flex-col items-center">
                        <Award className="w-4 h-4" />
                        <span className="text-[8px] tracking-tight">2ND</span>
                      </div>
                    ) : rankNum === 3 ? (
                      <div className="text-amber-600 flex flex-col items-center">
                        <Award className="w-4 h-4" />
                        <span className="text-[8px] tracking-tight">3RD</span>
                      </div>
                    ) : (
                      <span className="text-sm text-white/40 font-bold font-mono">#{rankNum}</span>
                    )}
                  </div>

                  {/* Operative name and level statistics */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold font-sans ${isSelf ? 'text-neon-cyan glow-text' : 'text-white'}`}>
                        {operative.username}
                      </span>
                      {isSelf && (
                        <span className="text-[8px] bg-neon-cyan/20 border border-neon-cyan text-neon-cyan px-1 rounded uppercase tracking-widest font-extrabold scale-90">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-white/40 flex items-center gap-1.5 mt-0.5">
                      <span>lvl {operative.level}</span>
                      <span>•</span>
                      <span className="uppercase text-[9px] opacity-75">{operative.clanId ? 'SYNDICATE OPERATIVE' : 'SOLO_RUNNER'}</span>
                    </div>
                  </div>
                </div>

                {/* Counter Metric displaying Success Count */}
                <div className="flex items-center gap-5 text-right">
                  <div className="hidden sm:block">
                    <span className="text-[8px] text-white/30 uppercase block font-mono">Intel Siphoned</span>
                    <span className="text-xs text-white/70">{((operative.hackingSuccesses || 0) * 12).toLocaleString()} MB</span>
                  </div>
                  <div className="bg-black/60 border border-white/10 px-3 py-1.5 rounded flex items-center gap-2 min-w-[100px] justify-between">
                    <Cpu className={`w-3.5 h-3.5 ${rankNum === 1 ? 'text-neon-yellow animate-spin animate-duration-3000' : 'text-neon-cyan'}`} />
                    <div className="text-right">
                      <span className="text-[8px] text-white/30 block leading-none font-sans uppercase">Breaches</span>
                      <span className="text-xs font-bold text-[#00FF99] font-mono leading-none">
                        {operative.hackingSuccesses || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Futuristic Scanline decor */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/0 via-[#00FF99]/02 to-white/0 bg-[size:100%_4px] opacity-10" />
    </div>
  );
}
