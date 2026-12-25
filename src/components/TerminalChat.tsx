import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Send, Terminal as TermIcon, ShieldAlert, BadgeInfo, MessageSquare, TerminalSquare } from 'lucide-react';
import { db, handleFirestoreError } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { UserProfile, ChatMessage } from '../types';

interface TerminalChatProps {
  profile: UserProfile;
  user: any;
  chatMessages: ChatMessage[];
  chatInput: string;
  setChatInput: (val: string) => void;
  handleSendMessage: (e: React.FormEvent) => Promise<void>;
}

const triggerSynthSound = (type: 'send' | 'command' | 'warn' | 'click') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'send') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(700, ctx.currentTime);
      osc.frequency.setValueAtTime(950, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'command') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, ctx.currentTime);
      osc.frequency.setValueAtTime(650, ctx.currentTime + 0.06);
      osc.frequency.setValueAtTime(800, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } else if (type === 'warn') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(850, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    }
  } catch (e) {
    console.warn("Audio Context init blocked", e);
  }
};

export function TerminalChat({ profile, user, chatMessages, chatInput, setChatInput, handleSendMessage }: TerminalChatProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [localFeedbackLogs, setLocalFeedbackLogs] = useState<string[]>([]);

  // Scroll chat to bottom when message arrives
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [chatMessages, localFeedbackLogs]);

  // Handle command submissions locally for quick terminal feedback
  const handleSubmitInternal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !user || !chatInput.trim()) return;

    const trimmedInput = chatInput.trim();

    if (trimmedInput.startsWith('/')) {
      const parts = trimmedInput.split(' ');
      const cmd = parts[0].toLowerCase();

      if (cmd === '/help') {
        triggerSynthSound('command');
        setLocalFeedbackLogs(prev => [
          ...prev,
          `>>> [SYSTEM_HELP]: Active Commands are:`,
          `- /help : Display active net instructions.`,
          `- /stats : Audit personal cognitive microchip diagnostics.`,
          `- /roll : Test neural roll check (1 - 100).`
        ]);
        setChatInput('');
        return;
      }

      if (cmd === '/stats') {
        triggerSynthSound('command');
        setLocalFeedbackLogs(prev => [
          ...prev,
          `>>> [MICROCHIP_AUDIT]: Operator ${profile.username} (Lv.${profile.level}):`,
          `  STR: ${profile.stats.strength} | AGI: ${profile.stats.agility} | LOG: ${profile.stats.intelligence} | HACK: ${profile.stats.hacking}`,
          `  Total Credits: ${profile.credits}C | Next Rank progression: ${profile.experience % 100}/100XP`
        ]);
        setChatInput('');
        return;
      }

      if (cmd === '/roll') {
        triggerSynthSound('command');
        const rollVal = Math.floor(Math.random() * 100) + 1;
        const msgStr = `>>> [SYNAPSE_CHECK]: ${profile.username} rolled logic value: ${rollVal} / 100 (${
          rollVal > 75 ? 'OVERCLOCK SUCCESS' : rollVal > 40 ? 'NOMINAL BIAS' : 'GLITCH DETECTED'
        })`;

        try {
          await addDoc(collection(db, 'chat_messages'), {
            senderId: 'SYSTEM',
            senderName: 'SYSTEM_DAEMON',
            content: `Operator ${profile.username} rolled neural dice: ${rollVal}/100`,
            timestamp: serverTimestamp()
          });
        } catch (err) {
          console.error("Roll broadcast error", err);
        }

        setLocalFeedbackLogs(prev => [...prev, msgStr]);
        setChatInput('');
        return;
      }

      // If they typed something non-existent
      triggerSynthSound('warn');
      setLocalFeedbackLogs(prev => [...prev, `[COMMAND_ERROR]: Unknown command parameter: "${cmd}". Type /help.`]);
      setChatInput('');
      return;
    }

    // Normal message handling
    triggerSynthSound('send');
    await handleSendMessage(e);
  };

  return (
    <div className="h-full flex flex-col justify-between max-h-[500px]">
      <div className="text-white/20 text-[10px] uppercase tracking-widest border-b border-white/5 pb-2 mb-4">
        Global_Neural_Broadcast :: secure_subnet
      </div>

      {/* Main logs list */}
      <div
        ref={containerRef}
        className="flex-1 space-y-4 overflow-y-auto mb-4 custom-scrollbar pr-2 min-h-[300px]"
      >
        {chatMessages.map((msg, idx) => {
          const isSystem = msg.senderId === 'SYSTEM';
          const isMe = msg.senderId === user.uid;
          
          return (
            <div
              key={msg.id || idx}
              className={`flex flex-col space-y-1 block max-w-xl ${isMe ? 'ml-auto text-right items-end' : ''}`}
            >
              <div className="flex items-center gap-2 text-[10px]">
                {!isMe && (
                  <span className={`font-bold ${isSystem ? 'text-red-500 font-mono' : 'text-neon-cyan font-mono'}`}>
                    [{msg.senderName}]
                  </span>
                )}
                {isMe && <span className="font-bold text-neon-magenta font-mono">[YOU]</span>}
                <span className="text-[8px] text-white/20">
                  {msg.timestamp ? new Date(msg.timestamp.toDate()).toLocaleTimeString() : 'syncing...'}
                </span>
              </div>
              
              <div
                className={`text-xs p-3 font-mono border-l-2 leading-relaxed max-w-md ${
                  isSystem
                    ? 'bg-red-500/10 border-red-500 text-red-400 font-bold'
                    : isMe
                    ? 'bg-neon-magenta/10 border-neon-magenta text-white/90 text-left'
                    : 'bg-white/5 border-white/10 text-white/80'
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}

        {/* Local diagnostics messages (instant system reports) */}
        {localFeedbackLogs.map((logLine, fIdx) => (
          <div key={fIdx} className="flex flex-col space-y-1">
            <div className="flex items-center gap-2 text-[10px] font-mono text-neon-cyan">
              <span>[REDA_SYS_PROMPT]</span>
              <span className="text-[8px] text-white/20">LOCAL</span>
            </div>
            <div className="text-xs p-3 bg-neon-cyan/5 border-l-2 border-neon-cyan text-neon-cyan font-mono leading-relaxed whitespace-pre-line">
              {logLine}
            </div>
          </div>
        ))}
      </div>

      {/* Inputs and Quick actions bar */}
      <div className="space-y-3">
        {/* Quick helper shortcuts */}
        <div className="flex gap-2 font-mono text-[9px] text-white/40 uppercase">
          <span className="text-white/20 flex items-center">System commands:</span>
          <button
            onClick={() => {
              triggerSynthSound('click');
              setChatInput('/help');
            }}
            className="px-2 py-1 bg-white/5 border border-white/5 hover:border-white/20 hover:text-white transition-all text-[8px]"
          >
            /help
          </button>
          <button
            onClick={() => {
              triggerSynthSound('click');
              setChatInput('/stats');
            }}
            className="px-2 py-1 bg-white/5 border border-white/5 hover:border-white/20 hover:text-white transition-all text-[8px]"
          >
            /stats
          </button>
          <button
            onClick={() => {
              triggerSynthSound('click');
              setChatInput('/roll');
            }}
            className="px-2 py-1 bg-white/5 border border-white/5 hover:border-white/20 hover:text-white transition-all text-[8px]"
          >
            /roll
          </button>
        </div>

        {/* Submission Form */}
        <form onSubmit={handleSubmitInternal} className="flex gap-2 bg-black/50 border border-white/10 p-1 rounded">
          <input
            type="text"
            required
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Input neural broadcast packet or type /commands..."
            className="flex-1 bg-transparent p-3 text-xs font-mono text-neon-cyan outline-none"
          />
          <button
            type="submit"
            className="px-6 bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan hover:text-black transition-all flex items-center justify-center border-l border-white/10"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
