import React from 'react';
import { motion } from 'framer-motion';

interface CyberTerminalProps {
  children: React.ReactNode;
  title?: string;
}

export const CyberTerminal: React.FC<CyberTerminalProps> = ({ children, title = "NEON SYNDICATE: RPG ONLINE" }) => {
  return (
    <div className="min-h-screen bg-dark-surface text-[#E0E0E0] scanlines font-sans p-6 gap-6 flex flex-col select-none">
      <div className="max-w-7xl mx-auto w-full flex flex-col h-[92vh] gap-6">
        {/* Header Navigation */}
        <header className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-neon-magenta rounded-sm flex items-center justify-center shadow-[0_0_15px_rgba(255,0,85,0.4)]">
              <span className="text-white font-bold text-xl uppercase">C</span>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight uppercase">
                {title} <span className="text-white/40 text-sm ml-2 font-mono">v0.8.4-stable</span>
              </h1>
              <p className="text-[10px] text-neon-cyan font-mono uppercase tracking-[0.2em]">Deployment_Subsystem_Active</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase text-white/40 tracking-widest">System Latency</span>
              <span className="text-sm font-mono tracking-tighter">0.042ms</span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase text-white/40 tracking-widest">Uptime</span>
              <span className="text-sm font-mono tracking-tighter">142:09:55</span>
            </div>
          </div>
        </header>

        {/* Main Area */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex-1 overflow-y-auto scrollbar-hide"
          >
            {children}
          </motion.div>
        </div>

        {/* Bottom Micro-Bar */}
        <footer className="flex items-center justify-between text-[10px] uppercase text-white/20 tracking-[0.2em] pt-4 border-t border-white/5">
          <span>System Core: Redline-OS</span>
          <div className="flex gap-8">
            <span>Encryption: AES-256</span>
            <span>Build Node: 0xF24_SEOUL</span>
          </div>
        </footer>
      </div>

      {/* Visual background elements */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-[0.02] bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
    </div>
  );
};
