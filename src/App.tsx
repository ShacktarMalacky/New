/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { auth, db, signInWithGoogle, handleFirestoreError } from './lib/firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, orderBy, limit, addDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { UserProfile, WorldLog, Clan, ChatMessage, Stats } from './types';
import { CyberTerminal } from './components/CyberTerminal';
import { LogIn, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Modular Cyberpunk Subcomponents
import { HackingConsole } from './components/HackingConsole';
import { MissionsPanel } from './components/MissionsPanel';
import { SyndicatesPanel } from './components/SyndicatesPanel';
import { AvatarConfigurator } from './components/AvatarConfigurator';
import { TerminalChat } from './components/TerminalChat';
import { EternityEngine } from './components/EternityEngine';
import { NetrunnerRanking } from './components/NetrunnerRanking';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<WorldLog[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [clans, setClans] = useState<Clan[]>([]);
  const [activeTab, setActiveTab] = useState<'status' | 'missions' | 'hacking' | 'avatar' | 'chat' | 'clans' | 'eternity'>('status');
  const [chatInput, setChatInput] = useState('');
  const [userClan, setUserClan] = useState<Clan | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error("Authentication error caught:", err);
      if (err.code === 'auth/popup-blocked' || err.message?.includes('popup-blocked')) {
        setAuthError('popup-blocked');
      } else {
        setAuthError(err.message || String(err));
      }
    }
  };

  // Authentication & Public Logs Subscription (Safe, unrestricted public lists)
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        await ensureUserProfile(u);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    const logsQuery = query(collection(db, 'world_logs'), orderBy('timestamp', 'desc'), limit(10));
    const unsubscribeLogs = onSnapshot(logsQuery, (snapshot) => {
      const newLogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WorldLog));
      setLogs(newLogs);
    }, (error) => {
      console.warn("Public logs connection retry scheduled...", error);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeLogs();
    };
  }, []);

  // Secure Subscriptions: ONLY trigger queries when user is authenticated!
  useEffect(() => {
    if (!user) {
      setChatMessages([]);
      setClans([]);
      return;
    }

    const chatQuery = query(collection(db, 'chat_messages'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribeChat = onSnapshot(chatQuery, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage)).reverse();
      setChatMessages(msgs);
    }, (error) => {
      console.error("Chat subscription error:", error);
    });

    const clansQuery = query(collection(db, 'clans'), limit(20));
    const unsubscribeClans = onSnapshot(clansQuery, (snapshot) => {
      setClans(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Clan)));
    }, (error) => {
      console.error("Clans subscription error:", error);
    });

    // Profile listener
    const userRef = doc(db, 'users', user.uid);
    const unsubscribeProfile = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile({ uid: user.uid, ...docSnap.data() } as UserProfile);
      }
    }, (error) => {
      console.error("Profile subscription error:", error);
    });

    return () => {
      unsubscribeChat();
      unsubscribeClans();
      unsubscribeProfile();
    };
  }, [user]);

  // Synergistic Clan active updates
  useEffect(() => {
    if (profile?.clanId) {
      const unsubscribeClan = onSnapshot(doc(db, 'clans', profile.clanId), (docSnap) => {
        if (docSnap.exists()) {
          const clanData = { id: docSnap.id, ...docSnap.data() } as Clan;
          setUserClan(clanData);
          handlePassiveIncome(clanData);
        }
      }, (error) => {
        console.error("Clan data subscriber error:", error);
      });
      return () => unsubscribeClan();
    } else {
      setUserClan(null);
    }
  }, [profile?.clanId]);

  const handlePassiveIncome = async (clan: Clan) => {
    if (!profile || !user || !clan.updatedAt) return;
    
    const lastUpdate = clan.updatedAt.toDate().getTime();
    const now = Date.now();
    const secondsPassed = Math.floor((now - lastUpdate) / 1000);
    
    const interval = 60;
    if (secondsPassed >= interval) {
      const intervalsPassed = Math.floor(secondsPassed / interval);
      const gain = intervalsPassed * clan.hubLevel;
      
      if (gain > 0) {
        const clanRef = doc(db, 'clans', clan.id);
        const userRef = doc(db, 'users', user.uid);
        
        try {
          await updateDoc(clanRef, {
            updatedAt: serverTimestamp(),
            bank: clan.bank + gain
          });
          await updateDoc(userRef, {
            credits: profile.credits + gain
          });
        } catch (e) {
          console.error("Passive income sync failed", e);
        }
      }
    }
  };

  const ensureUserProfile = async (u: User) => {
    try {
      const userRef = doc(db, 'users', u.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        setProfile({ uid: u.uid, ...userSnap.data() } as UserProfile);
      } else {
        const newProfile: Omit<UserProfile, 'uid'> = {
          username: u.displayName || 'Cyber_Runner',
          credits: 1000,
          level: 1,
          experience: 0,
          stats: {
            strength: 5,
            agility: 5,
            intelligence: 8,
            hacking: 10
          }
        };
        await setDoc(userRef, newProfile).catch(e => handleFirestoreError(e, 'create', `users/${u.uid}`));
        setProfile({ uid: u.uid, ...newProfile });
        
        // Welcome notification
        await addDoc(collection(db, 'world_logs'), {
          message: `${newProfile.username} has jacked into the grid.`,
          type: 'info',
          timestamp: serverTimestamp()
        }).catch(e => handleFirestoreError(e, 'create', 'world_logs'));
      }
    } catch (e) {
      handleFirestoreError(e, 'get', `users/${u.uid}`);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !user || !chatInput.trim()) return;

    try {
      await addDoc(collection(db, 'chat_messages'), {
        senderId: user.uid,
        senderName: profile.username,
        content: chatInput.trim(),
        timestamp: serverTimestamp()
      });
      setChatInput('');
    } catch (e) {
      handleFirestoreError(e, 'create', 'chat_messages');
    }
  };

  const handleUpgradeHub = async () => {
    if (!userClan || !profile || !user) return;
    const cost = userClan.hubLevel * 1000;
    
    if (profile.credits < cost) {
      alert(`Insufficient credits. Upgrade requires ${cost}C.`);
      return;
    }

    try {
      await updateDoc(doc(db, 'clans', userClan.id), {
        hubLevel: userClan.hubLevel + 1,
        updatedAt: serverTimestamp()
      });
      await updateDoc(doc(db, 'users', user.uid), {
        credits: profile.credits - cost
      });
      
      await addDoc(collection(db, 'world_logs'), {
        message: `Syndicate [${userClan.name}] upgraded their Neural Hub to Lv.${userClan.hubLevel + 1}.`,
        type: 'info',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'update', `clans/${userClan.id}`);
    }
  };

  const handleUpgradeStat = async (statName: keyof Stats) => {
    if (!profile || !user) return;
    const upgradeCost = 600;
    if (profile.credits < upgradeCost) {
      alert(`Insufficient Credits. Installing a neural sub-chip requires ${upgradeCost}C.`);
      return;
    }

    const currentBase = profile.baseStats || {
      strength: 5,
      agility: 5,
      intelligence: 5,
      hacking: 5
    };

    const nextBase = {
      ...currentBase,
      [statName]: currentBase[statName] + 1
    };

    const activeHair = profile.avatar?.hair || 'Neon_Buzz';
    const activeImplant = profile.avatar?.implant || 'Ocular_Mk2';
    const activeClothing = profile.avatar?.clothing || 'Street_Runner';

    const hairBonus = {
      Neon_Buzz: { strength: 1, agility: 0, intelligence: 0, hacking: 0 },
      Cyber_Spikes: { strength: 0, agility: 1, intelligence: 0, hacking: 0 },
      Chrome_Fade: { strength: 0, agility: 0, intelligence: 1, hacking: 0 },
      Glitch_Braid: { strength: 0, agility: 0, intelligence: 0, hacking: 1 }
    }[activeHair as 'Neon_Buzz' | 'Cyber_Spikes' | 'Chrome_Fade' | 'Glitch_Braid'] || { strength: 0, agility: 0, intelligence: 0, hacking: 0 };

    const implantBonus = {
      Ocular_Mk2: { strength: 0, agility: 0, intelligence: 0, hacking: 2 },
      Neural_Link_v4: { strength: 0, agility: 0, intelligence: 2, hacking: 0 },
      Subdermal_Armor: { strength: 2, agility: 0, intelligence: 0, hacking: 0 },
      Tech_Jaw: { strength: 0, agility: 2, intelligence: 0, hacking: 0 }
    }[activeImplant as 'Ocular_Mk2' | 'Neural_Link_v4' | 'Subdermal_Armor' | 'Tech_Jaw'] || { strength: 0, agility: 0, intelligence: 0, hacking: 0 };

    const clothingBonus = {
      Street_Runner: { strength: 0, agility: 3, intelligence: 0, hacking: 0 },
      Corp_Suit_v2: { strength: 0, agility: 0, intelligence: 3, hacking: 0 },
      Tactical_Vest: { strength: 3, agility: 0, intelligence: 0, hacking: 0 },
      Neon_Poncho: { strength: 0, agility: 0, intelligence: 0, hacking: 3 }
    }[activeClothing as 'Street_Runner' | 'Corp_Suit_v2' | 'Tactical_Vest' | 'Neon_Poncho'] || { strength: 0, agility: 0, intelligence: 0, hacking: 0 };

    const nextStats = {
      strength: nextBase.strength + hairBonus.strength + implantBonus.strength + clothingBonus.strength,
      agility: nextBase.agility + hairBonus.agility + implantBonus.agility + clothingBonus.agility,
      intelligence: nextBase.intelligence + hairBonus.intelligence + implantBonus.intelligence + clothingBonus.intelligence,
      hacking: nextBase.hacking + hairBonus.hacking + implantBonus.hacking + clothingBonus.hacking
    };

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        credits: profile.credits - upgradeCost,
        baseStats: nextBase,
        stats: nextStats
      });

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} integrated custom cognitive cybernetics (+1 ${statName.toUpperCase()}).`,
        type: 'info',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'update', `users/${user.uid}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360, scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="w-16 h-16 border-2 border-neon-magenta shadow-[0_0_20px_#FF0055]"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <CyberTerminal title="AUTHENTICATION_REQUIRED">
        <div className="flex flex-col items-center justify-center space-y-12 py-32">
          <div className="text-center space-y-4">
            <h2 className="text-5xl font-bold glow-text tracking-[0.4em] text-white">REDLINE_SYNC</h2>
            <div className="h-0.5 w-64 mx-auto bg-gradient-to-r from-transparent via-neon-magenta to-transparent" />
            <p className="text-white/40 max-w-md mx-auto font-mono text-xs uppercase tracking-widest">Awaiting neural handshake protocol...</p>
          </div>
          
          <button 
            onClick={handleLogin}
            className="group relative px-10 py-5 bg-neon-magenta text-white font-bold uppercase tracking-widest hover:brightness-125 transition-all shadow-[0_0_30px_rgba(255,0,85,0.4)] flex items-center space-x-4 cursor-pointer"
          >
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            <LogIn className="w-6 h-6 relative z-10" />
            <span className="text-lg relative z-10">Initialize Sync</span>
          </button>

          <AnimatePresence>
            {authError === 'popup-blocked' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-5 bg-gradient-to-b from-[#ff0055]/10 to-[#ff0055]/5 border border-[#ff0055]/40 text-white/90 text-xs font-mono rounded-lg max-w-md mx-auto space-y-4 shadow-[0_0_20px_rgba(255,0,85,0.2)] text-center relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#ff0055]" />
                <p className="text-neon-magenta font-bold uppercase tracking-wider flex items-center justify-center gap-2">
                  <span>⚠️</span> POPUP_BLOCKED_BY_BROWSER
                </p>
                <p className="text-[10px] text-white/60 leading-relaxed uppercase">
                  Your browser blocked the login pop-up. To authorize connection, open this application in a new tab or manually allow pop-ups for this domain in browser settings.
                </p>
                <div className="pt-2 flex justify-center">
                  <a 
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-5 py-3 bg-neon-cyan/20 border border-neon-cyan text-neon-cyan font-bold hover:bg-neon-cyan hover:text-black transition-all text-[10px] uppercase tracking-widest shadow-[0_0_15px_rgba(0,255,153,0.15)] hover:shadow-[0_0_25px_rgba(0,255,153,0.3)] animate-bounce"
                  >
                    Open in New Tab 🌐
                  </a>
                </div>
              </motion.div>
            )}

            {authError && authError !== 'popup-blocked' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-4 bg-red-950/40 border border-red-500/40 text-red-200 text-xs font-mono rounded-lg max-w-md mx-auto space-y-2 text-center"
              >
                <p className="text-red-400 font-bold uppercase tracking-widest">⚠️ AUTH_HANDSHAKE_FAILED</p>
                <p className="text-[10px] opacity-70 break-all">{authError}</p>
                <p className="text-[9px] text-white/30 pt-1">Double check internet or reload browser frame.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </CyberTerminal>
    );
  }

  return (
    <CyberTerminal title={`LOGGED_IN :: ${profile?.username?.toUpperCase()}`}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full pb-6">
        {/* Left Column: Build Config / Profile */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white/5 border border-white/10 p-6 rounded-lg backdrop-blur-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-[10px] font-bold uppercase text-white/40 tracking-[0.2em] flex items-center gap-2">
                <Shield className="w-3 h-3 text-neon-magenta" />
                Profile_Matrix
              </h2>
              <div className="px-2 py-1 bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan text-[8px] font-bold uppercase">Active</div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-black/40 border-l-2 border-neon-magenta group hover:bg-black/60 transition-colors">
                <span className="text-[10px] uppercase text-white/40">Operator</span>
                <span className="text-xs font-mono text-white/80 font-bold">{profile?.username}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-black/40 border-l-2 border-neon-cyan group hover:bg-black/60 transition-colors">
                <span className="text-[10px] uppercase text-white/40">Credits</span>
                <span className="text-xs font-mono text-[#00FF99] glow-text font-bold">{profile?.credits.toLocaleString()}C</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-black/40 border-l-2 border-neon-yellow group hover:bg-black/60 transition-colors">
                <span className="text-[10px] uppercase text-white/40">Platform</span>
                <span className="text-xs font-mono text-white/80 font-bold">REDLINE_OS_v4.2</span>
              </div>
            </div>

            <div className="mt-8 space-y-4">
              <div className="flex justify-between text-[10px] uppercase tracking-[0.2em] text-white/40">
                <span>Neural Level {profile?.level}</span>
                <span>XP: {(profile?.experience || 0) % 100}%</span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(profile?.experience || 0) % 100}%` }}
                  className="h-full bg-neon-magenta shadow-[0_0_12px_#FF0055]"
                />
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 p-6 rounded-lg flex-1">
            <h2 className="text-[10px] font-bold uppercase text-white/40 mb-3 tracking-[0.2em] border-b border-white/10 pb-2">Cognitive_Augments</h2>
            <p className="text-[8px] text-white/30 uppercase font-mono tracking-tight mb-4">Install permanent sub-dermal chips (600C):</p>
            <div className="grid grid-cols-2 gap-4">
              <SmallStat label="Strength" value={profile?.stats.strength || 0} onUpgrade={() => handleUpgradeStat('strength')} upgradeCost={600} />
              <SmallStat label="Agility" value={profile?.stats.agility || 0} onUpgrade={() => handleUpgradeStat('agility')} upgradeCost={600} />
              <SmallStat label="Logic" value={profile?.stats.intelligence || 0} onUpgrade={() => handleUpgradeStat('intelligence')} upgradeCost={600} />
              <SmallStat label="Brute_Hacking" value={profile?.stats.hacking || 0} onUpgrade={() => handleUpgradeStat('hacking')} upgradeCost={600} />
            </div>
            
            <div className="mt-12 space-y-4">
              <button 
                onClick={() => setActiveTab('eternity')}
                className="w-full py-4 bg-neon-cyan/20 border-2 border-neon-cyan text-neon-cyan font-extrabold uppercase text-xs tracking-widest hover:bg-neon-cyan hover:text-black transition-all shadow-[0_0_20px_rgba(0,255,153,0.3)] cursor-pointer animate-pulse"
              >
                Initialize Eternity_OS 👁️
              </button>
               <button 
                onClick={() => setActiveTab('hacking')}
                className="w-full py-4 bg-neon-magenta/10 border border-neon-magenta text-neon-magenta font-bold uppercase text-xs tracking-widest hover:bg-neon-magenta hover:text-white transition-all shadow-[0_0_15px_rgba(255,0,85,0.2)] cursor-pointer"
              >
                Execute Breach.exe
              </button>
              <button 
                onClick={() => signOut(auth)}
                className="w-full py-2 text-[9px] uppercase font-bold tracking-[0.4em] text-white/20 hover:text-red-500 transition-colors cursor-pointer"
              >
                Termination Hook
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Terminal Window */}
        <div className="lg:col-span-8 flex flex-col bg-black border border-white/10 rounded-lg overflow-hidden shadow-2xl relative">
          <div className="bg-white/5 px-6 py-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex gap-6 items-center flex-wrap">
              <TabButton active={activeTab === 'status'} onClick={() => setActiveTab('status')}>COMM_FEED</TabButton>
              <TabButton active={activeTab === 'chat'} onClick={() => setActiveTab('chat')}>GLOBAL_CHAT</TabButton>
              <TabButton active={activeTab === 'clans'} onClick={() => setActiveTab('clans')}>SYNDICATES</TabButton>
              <TabButton active={activeTab === 'missions'} onClick={() => setActiveTab('missions')}>JOBS_QUEUE</TabButton>
              <TabButton active={activeTab === 'avatar'} onClick={() => setActiveTab('avatar')}>AVATAR_CFG</TabButton>
              <TabButton active={activeTab === 'hacking'} onClick={() => setActiveTab('hacking')}>TERMINAL_I/O</TabButton>
              <TabButton active={activeTab === 'eternity'} onClick={() => setActiveTab('eternity')}>ETERNITY_SYS 👁️</TabButton>
            </div>
            <div className="flex gap-2">
              <div className="w-2 h-2 rounded-full bg-[#FF0055] animate-pulse"></div>
              <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
              <div className="w-2 h-2 rounded-full bg-[#00FF99]"></div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-8 font-mono text-sm leading-relaxed custom-scrollbar">
            <AnimatePresence mode="wait">
              {activeTab === 'status' && (
                <motion.div 
                  key="status"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4 text-xs"
                >
                  <div className="text-white/20 text-[10px] mb-8 border-b border-white/5 pb-2 uppercase tracking-widest">Incoming Data Stream...</div>
                  {logs.map((log, idx) => (
                    <motion.div 
                      key={log.id || idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.02 }}
                      className="flex space-x-6 group"
                    >
                      <span className="text-white/20 min-w-[80px]">[{log.timestamp ? new Date(log.timestamp.toDate()).toLocaleTimeString() : 'WAITING'}]</span>
                      <span className={`
                        ${log.type === 'hacking' ? 'text-neon-magenta text-shadow-magenta font-bold' : 
                          log.type === 'mission' ? 'text-neon-yellow font-bold' : 
                          log.type === 'alert' ? 'text-red-500 font-bold' :
                          'text-[#00FF99]'} 
                        group-hover:translate-x-1 transition-transform
                      `}>
                        <span className="opacity-40 select-none mr-2">{">>>"}</span>
                        {log.message.toUpperCase()}
                      </span>
                    </motion.div>
                  ))}
                  <div className="mt-8 flex items-center gap-2">
                    <div className="w-2 h-4 bg-[#00FF99] animate-pulse"></div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'chat' && (
                <motion.div 
                  key="chat"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {profile && (
                    <TerminalChat
                      profile={profile}
                      user={user}
                      chatMessages={chatMessages}
                      chatInput={chatInput}
                      setChatInput={setChatInput}
                      handleSendMessage={handleSendMessage}
                    />
                  )}
                </motion.div>
              )}

              {activeTab === 'clans' && (
                <motion.div 
                  key="clans"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {profile && (
                    <SyndicatesPanel
                      profile={profile}
                      user={user}
                      clans={clans}
                      userClan={userClan}
                      handleUpgradeHub={handleUpgradeHub}
                    />
                  )}
                </motion.div>
              )}

              {activeTab === 'missions' && (
                <motion.div 
                  key="missions"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {profile && (
                    <MissionsPanel
                      profile={profile}
                      user={user}
                    />
                  )}
                </motion.div>
              )}

              {activeTab === 'avatar' && (
                <motion.div 
                  key="avatar"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {profile && (
                    <AvatarConfigurator
                      profile={profile}
                      user={user}
                    />
                  )}
                </motion.div>
              )}

              {activeTab === 'hacking' && (
                <motion.div 
                  key="hacking"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {profile && (
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                      <div className="xl:col-span-2">
                        <HackingConsole
                          profile={profile}
                          user={user}
                        />
                      </div>
                      <div className="xl:col-span-1">
                        <NetrunnerRanking
                          currentProfile={profile}
                        />
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'eternity' && (
                <motion.div 
                  key="eternity"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {profile && (
                    <EternityEngine
                      profile={profile}
                      user={user}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Status Footer */}
          <div className="px-8 py-4 border-t border-white/10 flex justify-between bg-white/5 items-center">
            <div className="flex gap-12">
              <div className="space-y-1">
                <p className="text-[8px] uppercase text-white/40 tracking-widest">Neural Load</p>
                <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-neon-magenta w-[42%] shadow-[0_0_8px_#FF0055]"></div>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[8px] uppercase text-white/40 tracking-widest">Net Latency</p>
                <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-[#00FF99] w-[18%] shadow-[0_0_8px_#00FF99]"></div>
                </div>
              </div>
            </div>
            <div className="text-[9px] font-mono text-white/20 uppercase tracking-tighter">
              Node: 0x8F_SEOUL_EDGE
            </div>
          </div>
        </div>
      </div>
    </CyberTerminal>
  );
}

function SmallStat({ 
  label, 
  value, 
  onUpgrade, 
  upgradeCost 
}: { 
  label: string; 
  value: number; 
  onUpgrade?: () => void; 
  upgradeCost?: number; 
}) {
  return (
    <div className="bg-black/40 border border-white/5 p-4 rounded hover:border-white/20 transition-all flex flex-col items-center justify-center gap-1 group relative overflow-hidden">
      <div className="text-[8px] uppercase text-white/40 tracking-widest group-hover:text-white/60 transition-colors">{label}</div>
      <div className="text-sm font-mono text-white font-bold group-hover:text-neon-cyan transition-colors">{value}</div>
      {onUpgrade && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onUpgrade();
          }}
          className="mt-2 text-[8px] font-mono uppercase bg-neon-cyan/20 border border-neon-cyan/40 text-neon-cyan px-2 py-1 rounded hover:bg-neon-cyan hover:text-black transition-all cursor-pointer"
          title={`Upgrade for ${upgradeCost} Credits`}
        >
          +{upgradeCost}C UPGRADE
        </button>
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean, onClick: () => void, children: React.ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className={`px-3 py-1.5 text-[10px] font-mono tracking-widest uppercase transition-all border rounded-sm cursor-pointer ${
        active ? 'bg-white/10 text-white border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.05)]' : 'text-white/30 border-transparent hover:text-white/60 hover:bg-white/5'
      }`}
    >
      {children}
    </button>
  );
}
