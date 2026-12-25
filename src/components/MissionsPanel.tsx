import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, MapPin, Zap, Crosshair, HelpCircle, HardDrive, Cpu, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { doc, getDoc, setDoc, updateDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { UserProfile } from '../types';

interface MissionsPanelProps {
  profile: UserProfile;
  user: any;
}

const JOBS_POOL = [
  {
    id: 'job1',
    title: 'Arasaka Sub-grid Infilitration',
    desc: 'Access the restricted Arasaka sub-grid, bypass their proxy gates, and download local blueprints. Watch out for heavy intrusion alarms.',
    reward: 250,
    difficulty: 3,
    type: 'hacking' as const,
    steps: ['Establish handshake', 'Probe sub-grid rules', 'Download CAD specs', 'Purge gateway logs']
  },
  {
    id: 'job2',
    title: 'Sindon Slums Bio-Drip Pick-up',
    desc: 'Retrieve raw neural stabilizer formula from a back-alley medic at Sindon Slums and deliver it to our handler. Keep a stealth profile.',
    reward: 100,
    difficulty: 1,
    type: 'courier' as const,
    steps: ['Locate street handler', 'Purchase stabilizer case', 'Deactivate tracking tag', 'Drop-off raw codes']
  },
  {
    id: 'job3',
    title: 'Militech Defense Hub Purp-Out',
    desc: 'Divert power lines from an active Militech patrol drone recharging node. Highly tactical, keep your signal shielded.',
    reward: 480,
    difficulty: 4,
    type: 'combat' as const,
    steps: ['Decrypt shunt frequency', 'Hijack relay hub', 'Siphon heavy batteries', 'Deploy EMP shielding']
  },
  {
    id: 'job4',
    title: 'Orbital Shunt Data-Siphon',
    desc: 'Siphon satellite orbital routing codes. This information is needed to route black-market contraband safely around sector boundaries.',
    reward: 600,
    difficulty: 5,
    type: 'hacking' as const,
    steps: ['Sync antenna arrays', 'Bypass ionospheric distortion', 'Siphon telemetry files', 'Re-route drone streams']
  }
];

const triggerSynthSound = (type: 'beep' | 'success' | 'click' | 'step') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'step') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(350, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
  } catch (e) {
    console.warn('Audio Context is blocked', e);
  }
};

export function MissionsPanel({ profile, user }: MissionsPanelProps) {
  const [activeMission, setActiveMission] = useState<any>(null);
  const [loadingActive, setLoadingActive] = useState(true);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [isInjecting, setIsInjecting] = useState(false);

  useEffect(() => {
    fetchActiveMission();
  }, [user.uid]);

  const fetchActiveMission = async () => {
    setLoadingActive(true);
    try {
      // Find active mission in user's nested collection
      // For simplicity, we search the jobs pool against active missions stored on this user
      // Or look up doc with active status.
      // Let's check for any existing 'active' mission in the subcollection.
      // Let's fetch missions from the user's missions subcollection
      const activeRef = doc(db, 'users', user.uid, 'missions', 'active_job');
      const snap = await getDoc(activeRef);
      if (snap.exists() && snap.data().status === 'active') {
        const data = snap.data();
        const originalJob = JOBS_POOL.find(j => j.title === data.missionId) || JOBS_POOL[0];
        setActiveMission({
          ...originalJob,
          progress: data.progress || 0,
          acceptedAt: data.acceptedAt
        });
        setProgress(data.progress || 0);
        setLogs([`Re-established cyber-uplink. Status: ${data.progress}%`]);
      } else {
        setActiveMission(null);
      }
    } catch (e) {
      console.warn("No active mission found", e);
    } finally {
      setLoadingActive(false);
    }
  };

  const handleAcceptMission = async (job: typeof JOBS_POOL[0]) => {
    triggerSynthSound('click');
    if (activeMission) {
      alert("A contract is already in progress!");
      return;
    }

    try {
      const activeRef = doc(db, 'users', user.uid, 'missions', 'active_job');
      await setDoc(activeRef, {
        missionId: job.title,
        status: 'active',
        progress: 0,
        acceptedAt: serverTimestamp()
      });

      setActiveMission({
        ...job,
        progress: 0,
        acceptedAt: new Date()
      });
      setProgress(0);
      setLogs([`Accepted contract: ${job.title}`, `Neural interface injected. Standby...`]);

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} accepted mission: ${job.title}`,
        type: 'mission',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'create', `users/${user.uid}/missions`);
    }
  };

  const executeStep = async () => {
    if (!activeMission || isInjecting) return;
    setIsInjecting(true);
    triggerSynthSound('step');

    const nextProgress = Math.min(100, progress + 25);
    const stepIndex = Math.floor(progress / 25);
    const activeStepText = activeMission.steps[stepIndex] || 'Finalizing telemetry';

    const cleanLogs = [
      ...logs,
      `Executing: ${activeStepText}...`,
      `Injecting exploit vector... SUCCESS`
    ];
    setLogs(cleanLogs);
    setProgress(nextProgress);

    try {
      const activeRef = doc(db, 'users', user.uid, 'missions', 'active_job');

      if (nextProgress === 100) {
        // Completed the mission!
        triggerSynthSound('success');
        setLogs(prev => [...prev, `SYSTEM CORRUPTED: Secure key breached! Transmitting credits...`]);
        
        // Update both user mission status & user profile rewards
        await setDoc(activeRef, {
          status: 'completed',
          progress: 100
        }, { merge: true });

        const userRef = doc(db, 'users', user.uid);
        const newCredits = profile.credits + activeMission.reward;
        
        // Experience progression formula
        const experienceGain = activeMission.difficulty * 15;
        let nextXPMultiplier = profile.experience + experienceGain;
        let newLevel = profile.level;
        if (nextXPMultiplier >= newLevel * 100) {
          newLevel += 1;
          cleanLogs.push(`Progression sync successful! Operator level up (Lv.${newLevel})`);
        }

        await updateDoc(userRef, {
          credits: newCredits,
          experience: nextXPMultiplier,
          level: newLevel
        });

        await addDoc(collection(db, 'world_logs'), {
          message: `${profile.username} completed job [${activeMission.title}] (+${activeMission.reward}C, +${experienceGain}XP).`,
          type: 'mission',
          timestamp: serverTimestamp()
        });

        setTimeout(() => {
          setActiveMission(null);
          setProgress(0);
          setLogs([]);
        }, 3500);

      } else {
        await updateDoc(activeRef, {
          progress: nextProgress
        });
      }
    } catch (e) {
      handleFirestoreError(e, 'update', `users/${user.uid}/missions/active_job`);
    } finally {
      setIsInjecting(false);
    }
  };

  const handleAbandon = async () => {
    triggerSynthSound('beep');
    if (!confirm("Are you sure you want to abandon this contract? This triggers fine penalty.")) return;

    try {
      const activeRef = doc(db, 'users', user.uid, 'missions', 'active_job');
      await setDoc(activeRef, {
        status: 'failed',
        progress: 0
      }, { merge: true });

      const userRef = doc(db, 'users', user.uid);
      const penalty = 30;
      await updateDoc(userRef, {
        credits: Math.max(0, profile.credits - penalty)
      });

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} abandoned contracts on [${activeMission?.title}] and was penalized.`,
        type: 'alert',
        timestamp: serverTimestamp()
      });

      setActiveMission(null);
      setProgress(0);
      setLogs([]);
    } catch (e) {
      handleFirestoreError(e, 'update', `users/${user.uid}/missions/active_job`);
    }
  };

  if (loadingActive) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neon-cyan" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-white/20 text-[10px] uppercase tracking-widest border-b border-white/5 pb-2">
        AetherNet_Jobs_Board :: secure_handshake
      </div>

      <AnimatePresence mode="wait">
        {activeMission ? (
          <motion.div
            key="active"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white/5 border border-neon-yellow/30 p-6 rounded-lg relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-3 bg-neon-yellow/10 text-neon-yellow border-b border-l border-neon-yellow/20 text-[10px] uppercase tracking-widest font-mono">
              In Progress
            </div>

            {/* Left Col: Mission Controls */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-neon-yellow bg-neon-yellow/15 px-2 py-0.5 border border-neon-yellow/30 uppercase tracking-widest">
                    {activeMission.type}
                  </span>
                  <span className="text-xs text-white/30">Difficulty: {activeMission.difficulty}/5</span>
                </div>
                <h3 className="text-xl font-bold tracking-tight text-white mb-1 uppercase">{activeMission.title}</h3>
                <p className="text-xs text-white/50">{activeMission.desc}</p>
              </div>

              {/* Progress UI */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-mono text-white/40">
                  <span>Cyber-Load Progress</span>
                  <span className="text-neon-yellow font-bold">{progress}% / 100%</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5 relative">
                  <motion.div
                    className="h-full bg-neon-yellow shadow-[0_0_12px_#FFCC00]"
                    animate={{ width: `${progress}%` }}
                    transition={{ type: 'spring', stiffness: 60 }}
                  />
                </div>
              </div>

              {/* Steps overview */}
              <div className="grid grid-cols-2 gap-3 border-y border-white/5 py-4 font-mono text-[10px] text-white/40 uppercase">
                {activeMission.steps.map((step: string, sIdx: number) => {
                  const isDone = progress > sIdx * 25;
                  const isCurrent = progress === sIdx * 25;
                  return (
                    <div key={sIdx} className={`flex items-center gap-2 ${isDone ? 'text-[#00FF99]' : isCurrent ? 'text-neon-yellow font-bold' : ''}`}>
                      <div className={`w-2 h-2 rounded-full ${isDone ? 'bg-[#00FF99]' : isCurrent ? 'bg-neon-yellow animate-ping' : 'bg-white/10'}`} />
                      <span>{step}</span>
                    </div>
                  );
                })}
              </div>

              {/* Action triggers */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                {progress < 100 ? (
                  <button
                    onClick={executeStep}
                    disabled={isInjecting}
                    className="flex-1 py-4 bg-neon-yellow hover:brightness-110 text-black font-extrabold uppercase text-[10px] tracking-[0.2em] transition-all shadow-[0_0_15px_rgba(255,204,0,0.2)]"
                  >
                    {isInjecting ? 'Infiltrating Secure Ring...' : 'Inject Cybernetic Exploit'}
                  </button>
                ) : (
                  <div className="flex-1 text-center py-3 bg-[#00FF99]/10 border border-[#00FF99]/30 text-[#00FF99] uppercase text-xs tracking-widest font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#00FF99]" /> Contract Complete! Siphoning rewards
                  </div>
                )}
                <button
                  onClick={handleAbandon}
                  className="sm:w-36 py-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500 text-red-500 uppercase font-mono text-[9px] tracking-widest transition-all"
                >
                  Abandon
                </button>
              </div>
            </div>

            {/* Right Col: Diagnostics Output */}
            <div className="lg:col-span-5 bg-black border border-white/10 p-5 rounded-lg flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest block border-b border-white/10 pb-2">
                  System_Upload_Stream
                </span>
                <div className="space-y-2 max-h-[140px] overflow-y-auto font-mono text-[9px] text-white/50 pr-2">
                  {logs.map((logStr, lIdx) => (
                    <div key={lIdx} className="border-l-2 border-neon-yellow/30 pl-2">
                      {logStr}
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t border-white/5 pt-4 text-left font-mono space-y-1 mt-4 text-[9px] text-white/30">
                <div className="flex justify-between">
                  <span>Contract Bounty:</span>
                  <span className="text-neon-yellow">{activeMission.reward}C</span>
                </div>
                <div className="flex justify-between">
                  <span>Sub-Grid ICE level:</span>
                  <span className="text-white">{activeMission.difficulty} (Class-A)</span>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {JOBS_POOL.map(job => (
              <div
                key={job.id}
                className="bg-black/40 border border-white/10 p-5 rounded-lg hover:border-white/35 hover:scale-[1.01] transition-all group flex flex-col justify-between h-56 border-l-2 border-l-white/20 hover:border-l-neon-yellow"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        job.type === 'hacking' ? 'bg-neon-cyan shadow-[0_0_8px_rgb(0,243,255)]' :
                        job.type === 'courier' ? 'bg-[#00FF99] shadow-[0_0_8px_rgb(0,255,153)]' :
                        'bg-neon-magenta shadow-[0_0_8px_rgb(255,0,85)]'
                      }`} />
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/80 group-hover:text-white transition-colors">
                        {job.title}
                      </h4>
                    </div>
                    <span className="text-xs font-mono text-neon-yellow font-bold">{job.reward}C</span>
                  </div>
                  <p className="text-[10px] font-mono text-white/40 leading-relaxed flex-1 italic line-clamp-3">
                    "{job.desc}"
                  </p>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-white/5 mt-4">
                  <div className="flex space-x-1.5 items-center">
                    <span className="text-[8px] font-mono text-white/20 uppercase">Risk:</span>
                    <div className="flex space-x-1">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className={`w-1.5 h-1.5 rounded-full ${i < job.difficulty ? 'bg-neon-yellow' : 'bg-white/5'}`} />
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => handleAcceptMission(job)}
                    className="text-[9px] uppercase font-bold tracking-widest border border-white/25 px-4 py-2 hover:bg-neon-yellow hover:border-neon-yellow hover:text-black transition-all"
                  >
                    Accept Contract
                  </button>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
