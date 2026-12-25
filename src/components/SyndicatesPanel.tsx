import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, addDoc, collection, serverTimestamp, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { UserProfile, Clan } from '../types';
import { Landmark as BankIcon, Users as CoopIcon, Terminal, TrendingUp, Settings } from 'lucide-react';

interface SyndicatesPanelProps {
  profile: UserProfile;
  user: any;
  clans: Clan[];
  userClan: Clan | null;
  handleUpgradeHub: () => Promise<void>;
}

const triggerSynthSound = (type: 'success' | 'fail' | 'click' | 'wire') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'wire') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, ctx.currentTime);
      osc.frequency.setValueAtTime(1000, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === 'fail') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  } catch (e) {
    console.warn('Audio Context blocked', e);
  }
};

export function SyndicatesPanel({ profile, user, clans, userClan, handleUpgradeHub }: SyndicatesPanelProps) {
  const [formMode, setFormMode] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [bankWireInput, setBankWireInput] = useState('');
  const [submittingClan, setSubmittingClan] = useState(false);

  const handleCreateClanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDesc.trim()) return;
    if (profile.credits < 500) {
      triggerSynthSound('fail');
      alert("Insufficient credits. Forming a syndicate requires 500C.");
      return;
    }

    setSubmittingClan(true);
    triggerSynthSound('success');

    try {
      const clanRef = await addDoc(collection(db, 'clans'), {
        name: newName.trim(),
        description: newDesc.trim(),
        leaderId: user.uid,
        members: [user.uid],
        bank: 0,
        hubLevel: 1,
        updatedAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'users', user.uid), {
        clanId: clanRef.id,
        credits: profile.credits - 500
      });

      await addDoc(collection(db, 'world_logs'), {
        message: `Cooperative Syndicate [${newName.trim()}] has registered on Redline sub-nets.`,
        type: 'info',
        timestamp: serverTimestamp()
      });

      setNewName('');
      setNewDesc('');
      setFormMode(false);
    } catch (err) {
      handleFirestoreError(err, 'create', 'clans');
    } finally {
      setSubmittingClan(false);
    }
  };

  const handleJoinClan = async (clanId: string, clanName: string) => {
    triggerSynthSound('click');
    if (profile.clanId) {
      alert("You are already member of a Syndicate!");
      return;
    }

    try {
      await updateDoc(doc(db, 'clans', clanId), {
        members: arrayUnion(user.uid)
      });
      await updateDoc(doc(db, 'users', user.uid), {
        clanId: clanId
      });

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} has joined Syndicate [${clanName}].`,
        type: 'info',
        timestamp: serverTimestamp()
      });
      triggerSynthSound('success');
    } catch (e) {
      handleFirestoreError(e, 'update', `clans/${clanId}`);
    }
  };

  const wireFunds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userClan) return;
    const amount = parseInt(bankWireInput);
    if (isNaN(amount) || amount <= 0) {
      alert("Provide a valid positive credit value.");
      return;
    }
    if (profile.credits < amount) {
      triggerSynthSound('fail');
      alert("Insufficient credits in personal matrix!");
      return;
    }

    triggerSynthSound('wire');
    try {
      // Wire operation increments group bank and decrements player credits
      await updateDoc(doc(db, 'clans', userClan.id), {
        bank: userClan.bank + amount
      });
      await updateDoc(doc(db, 'users', user.uid), {
        credits: profile.credits - amount
      });

      setBankWireInput('');
      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} wired ${amount}C to Syndicate [${userClan.name}] vault.`,
        type: 'info',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'update', `clans/${userClan.id}`);
    }
  };

  const leaveClan = async () => {
    if (!userClan) return;
    if (userClan.leaderId === user.uid) {
      alert("As Syndicate Leader, you cannot leave. Dissolve or hand over leadership (Feature restricted matching Firebase blueprint rules).");
      return;
    }

    if (!confirm("Confirm dissociation with your current Syndicate?")) return;

    triggerSynthSound('fail');
    try {
      await updateDoc(doc(db, 'clans', userClan.id), {
        members: arrayRemove(user.uid)
      });
      await updateDoc(doc(db, 'users', user.uid), {
        clanId: "" // Empty string matches firebase rules removing association
      });

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} dissociated with Syndicate [${userClan.name}].`,
        type: 'info',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'update', `users/${user.uid}`);
    }
  };

  const activeUpgradeCost = userClan ? userClan.hubLevel * 1000 : 1000;

  return (
    <div className="space-y-6">
      <div className="text-white/20 text-[10px] uppercase tracking-widest border-b border-white/5 pb-2">
        Syndicate_Directory :: collective_hashes
      </div>

      <AnimatePresence mode="wait">
        {userClan ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Core Synergy Dashboard */}
            <div className="lg:col-span-8 bg-black/60 border border-white/10 p-6 rounded-lg space-y-6">
              <div className="flex justify-between items-start border-b border-white/5 pb-4">
                <div className="space-y-1">
                  <span className="text-[9px] text-[#00FF99] uppercase tracking-widest block font-mono">Affiliation Active</span>
                  <h3 className="text-2xl font-bold tracking-[0.2em] text-[#00FF99] glow-text select-text">
                    [ {userClan.name.toUpperCase()} ]
                  </h3>
                  <p className="text-xs text-white/50 select-text font-mono italic">"{userClan.description}"</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-white/40 uppercase tracking-widest block">Neural Hub Level</span>
                  <span className="text-2xl font-mono font-bold text-neon-cyan">Lv.{userClan.hubLevel}</span>
                </div>
              </div>

              {/* Bank Synergy & Wire Module */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/5 border border-white/5 p-5 rounded-lg flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-white/30 text-xs">
                      <BankIcon className="w-4 h-4 text-neon-cyan" />
                      <span>Syndicate Financial Vault</span>
                    </div>
                    <p className="text-2xl font-mono font-bold text-white select-text">
                      {userClan.bank.toLocaleString()}<span className="text-neon-cyan text-sm">C</span>
                    </p>
                    <p className="text-[10px] text-white/40">Used to back operatives or complete node investments.</p>
                  </div>

                  <form onSubmit={wireFunds} className="flex gap-2 border border-white/10 p-1 rounded bg-black/40 mt-4">
                    <input
                      type="number"
                      required
                      min="1"
                      value={bankWireInput}
                      onChange={(e) => setBankWireInput(e.target.value)}
                      placeholder="Wire credits..."
                      className="bg-transparent p-2 text-xs font-mono text-neon-cyan outline-none flex-1"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-neon-cyan/25 text-neon-cyan hover:bg-neon-cyan hover:text-black font-extrabold uppercase text-[9px] tracking-widest transition-all"
                    >
                      Wire
                    </button>
                  </form>
                </div>

                {/* Automated Miner arrays */}
                <div className="bg-white/5 border border-white/5 p-5 rounded-lg flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-white/30 text-xs">
                      <TrendingUp className="w-4 h-4 text-[#00FF99]" />
                      <span>Cooperative Neural Mining Array</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">Core Yield Rate:</span>
                      <span className="text-xs font-mono font-bold text-[#00FF99]">+{userClan.hubLevel}C / min</span>
                    </div>
                    <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden mt-3">
                      <motion.div
                        className="h-full bg-[#00FF99] shadow-[0_0_8px_#00FF99]"
                        animate={{ width: `${Math.min(100, userClan.hubLevel * 10)}%` }}
                        transition={{ duration: 1 }}
                      />
                    </div>
                  </div>

                  <div className="text-[9px] font-mono text-white/30 border-t border-white/5 pt-4 mt-3">
                    Increasing Neural Hub Level boosts collective mining yield speeds automatically.
                  </div>
                </div>
              </div>

              {/* Upgrade section */}
              <div className="bg-neon-yellow/5 border border-neon-yellow/30 p-6 rounded-lg flex flex-col sm:flex-row justify-between items-center gap-6">
                <div className="space-y-1">
                  <h4 className="text-sm font-extrabold text-neon-yellow uppercase tracking-widest">Upgrade Core Network Relay</h4>
                  <p className="text-xs text-white/40">
                    Upgrading Hub Core increases passive income rates. Requires <span className="text-neon-yellow font-bold">{activeUpgradeCost}C</span>.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    const cost = activeUpgradeCost;
                    if (profile.credits < cost) {
                      triggerSynthSound('fail');
                    } else {
                      triggerSynthSound('success');
                      await handleUpgradeHub();
                    }
                  }}
                  className="w-full sm:w-auto px-6 py-4 bg-neon-yellow hover:brightness-110 text-black font-extrabold text-[10px] tracking-widest uppercase transition-all"
                >
                  Upgrade core hub
                </button>
              </div>
            </div>

            {/* Right Col: Syndicates Active Members */}
            <div className="lg:col-span-4 bg-black border border-white/10 p-5 rounded-lg flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[10px] uppercase font-bold text-white/40 tracking-widest">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-neon-cyan" />
                    Operatives_List
                  </div>
                  <span>[ {userClan.members.length} ]</span>
                </div>

                <div className="space-y-2 h-[200px] overflow-y-auto custom-scrollbar">
                  {userClan.members.map((memberUid) => {
                    const isLeader = memberUid === userClan.leaderId;
                    const isCurrent = memberUid === user.uid;
                    return (
                      <div
                        key={memberUid}
                        className={`p-3 border text-xs font-mono flex justify-between items-center ${
                          isCurrent ? 'bg-neon-cyan/5 border-neon-cyan/20 text-neon-cyan' : 'bg-white/5 border-white/5 text-white/60'
                        }`}
                      >
                        <span className="truncate w-36 select-text">
                          {isCurrent ? profile.username : `OPERATIVE_${memberUid.slice(0, 6).toUpperCase()}`}
                        </span>
                        {isLeader ? (
                          <span className="text-[8px] px-1.5 py-0.5 bg-neon-magenta/10 border border-neon-magenta/30 text-neon-magenta font-bold">
                            LEADER
                          </span>
                        ) : (
                          <span className="text-[8px] text-white/20 uppercase font-bold">SYNCED</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={leaveClan}
                className="w-full py-3 bg-red-500/5 hover:bg-red-500/10 border border-red-500 text-red-500 uppercase font-mono text-[9px] tracking-widest transition-all mt-6"
              >
                Dissociate Syndicate Link
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="market"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Create Syndicate Panel */}
            <div className="bg-white/5 border border-white/10 p-6 rounded-lg flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="space-y-1">
                <h3 className="text-xl font-bold tracking-widest text-[#00FF99]">Syndicate_Unassigned</h3>
                <p className="text-xs text-white/40 max-w-xl">
                  You are currently a lone operator. Form a new cooperative Syndicate (Neural Link cost: 500C) or submit requests to join any existing syndicates registered below.
                </p>
              </div>

              {!formMode ? (
                <button
                  onClick={() => {
                    triggerSynthSound('click');
                    setFormMode(true);
                  }}
                  className="w-full md:w-64 py-4 bg-[#00FF99]/15 border border-[#00FF99] hover:bg-[#00FF99] hover:text-black text-[#00FF99] font-extrabold uppercase text-[10px] tracking-widest transition-all"
                >
                  Form new layout (500C)
                </button>
              ) : (
                <button
                  onClick={() => {
                    triggerSynthSound('click');
                    setFormMode(false);
                  }}
                  className="w-full md:w-32 py-4 border border-white/20 text-white/60 text-[10px] uppercase font-bold tracking-wider"
                >
                  Back
                </button>
              )}
            </div>

            {formMode ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-black/60 border border-[#00FF99]/50 p-6 rounded-lg max-w-xl mx-auto"
              >
                <form onSubmit={handleCreateClanSubmit} className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#00FF99]/20 pb-2 text-xs font-bold text-[#00FF99] uppercase tracking-widest mb-4">
                    <Terminal className="w-4 h-4" /> Assemble Syndicate Node
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase text-white/40 tracking-wider">Syndicate Identifier Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. NET_RUNNER_ASYLUM"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full p-3 bg-black border border-white/10 text-white text-xs font-mono focus:border-[#00FF99] outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase text-white/40 tracking-wider">Syndicate Directive Mantra</label>
                    <textarea
                      required
                      rows={2}
                      placeholder="e.g. Encrypting corporate assets. Decrypting future networks."
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      className="w-full p-3 bg-black border border-white/10 text-white text-xs font-mono focus:border-[#00FF99] outline-none resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingClan}
                    className="w-full py-4 bg-[#00FF99] text-black font-extrabold uppercase text-[10px] tracking-widest hover:brightness-110 transition-all shadow-[0_0_15px_rgba(0,255,153,0.3)]"
                  >
                    {submittingClan ? 'Establishing Relay Node...' : 'Establish collective link (-500C)'}
                  </button>
                </form>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {clans.map(clan => (
                  <div
                    key={clan.id}
                    className="bg-black/40 border border-white/10 p-5 rounded-lg flex flex-col justify-between h-48 border-l-2 border-l-white/20 hover:border-l-neon-cyan group hover:border-white/20 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="text-[9px] font-mono text-neon-cyan">HUB LEVEL: {clan.hubLevel}</span>
                        <div className="flex items-center gap-1 text-[9px] text-white/30 font-mono">
                          <Terminal className="w-3 h-3" /> Members: {clan.members.length}
                        </div>
                      </div>
                      <h4 className="text-xs font-bold text-white uppercase select-text group-hover:text-neon-cyan transition-colors">
                        {clan.name}
                      </h4>
                      <p className="text-[10px] font-mono text-white/40 italic line-clamp-2">
                        "{clan.description}"
                      </p>
                    </div>

                    <button
                      onClick={() => handleJoinClan(clan.id, clan.name)}
                      className="w-full py-2 bg-neon-cyan/10 hover:bg-neon-cyan hover:text-black border border-neon-cyan text-neon-cyan font-bold uppercase text-[9px] tracking-widest transition-all mt-4"
                    >
                      Sync Syndicate Link
                    </button>
                  </div>
                ))}
                {clans.length === 0 && (
                  <div className="col-span-full text-center py-12 border border-dashed border-white/10 text-white/30 text-xs uppercase tracking-widest font-mono">
                    No active syndicates registered. Be the first to deploy!
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
