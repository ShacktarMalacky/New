import React from 'react';
import { motion } from 'motion/react';
import { Shield, Cpu, Sparkles, Brain, Zap, Heart } from 'lucide-react';
import { doc, setDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError } from '../lib/firebase';
import { UserProfile } from '../types';

interface AvatarConfiguratorProps {
  profile: UserProfile;
  user: any;
}

const AVATAR_OPTIONS = {
  hair: [
    { name: 'Neon_Buzz', bonus: { strength: 1, agility: 0, intelligence: 0, hacking: 0 }, desc: 'Electro-charged buzzer (+1 Strength)' },
    { name: 'Cyber_Spikes', bonus: { strength: 0, agility: 1, intelligence: 0, hacking: 0 }, desc: 'Glitchy neon spikes (+1 Agility)' },
    { name: 'Chrome_Fade', bonus: { strength: 0, agility: 0, intelligence: 1, hacking: 0 }, desc: 'Liquid mercury shine (+1 Logic)' },
    { name: 'Glitch_Braid', bonus: { strength: 0, agility: 0, intelligence: 0, hacking: 1 }, desc: 'Static discharge braid (+1 Hacking)' }
  ],
  implant: [
    { name: 'Ocular_Mk2', bonus: { strength: 0, agility: 0, intelligence: 0, hacking: 2 }, desc: 'Optic analytics tracker (+2 Hacking)' },
    { name: 'Neural_Link_v4', bonus: { strength: 0, agility: 0, intelligence: 2, hacking: 0 }, desc: 'Overclocked logic chip (+2 Logic)' },
    { name: 'Subdermal_Armor', bonus: { strength: 2, agility: 0, intelligence: 0, hacking: 0 }, desc: 'Interwoven titanium weave (+2 Strength)' },
    { name: 'Tech_Jaw', bonus: { strength: 0, agility: 2, intelligence: 0, hacking: 0 }, desc: 'Vocal synthesizers (+2 Agility)' }
  ],
  clothing: [
    { name: 'Street_Runner', bonus: { strength: 0, agility: 3, intelligence: 0, hacking: 0 }, desc: 'Frictionless windbreaker (+3 Agility)' },
    { name: 'Corp_Suit_v2', bonus: { strength: 0, agility: 0, intelligence: 3, hacking: 0 }, desc: 'Subdermal thermal threads (+3 Logic)' },
    { name: 'Tactical_Vest', bonus: { strength: 3, agility: 0, intelligence: 0, hacking: 0 }, desc: 'Impact resistant plating (+3 Strength)' },
    { name: 'Neon_Poncho', bonus: { strength: 0, agility: 0, intelligence: 0, hacking: 3 }, desc: 'Fiber-optic neural cloak (+3 Hacking)' }
  ]
};

const triggerSynthSound = () => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, ctx.currentTime);
    osc.frequency.setValueAtTime(1500, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch (e) {
    console.warn('Audio Context blocked', e);
  }
};

export function AvatarConfigurator({ profile, user }: AvatarConfiguratorProps) {
  const currentHair = profile.avatar?.hair || 'Neon_Buzz';
  const currentImplant = profile.avatar?.implant || 'Ocular_Mk2';
  const currentClothing = profile.avatar?.clothing || 'Street_Runner';

  const handleUpdateConfig = async (category: 'hair' | 'implant' | 'clothing', value: string) => {
    triggerSynthSound();

    const newAvatar = {
      hair: category === 'hair' ? value : currentHair,
      implant: category === 'implant' ? value : currentImplant,
      clothing: category === 'clothing' ? value : currentClothing
    };

    // Recalculate stats dynamically based on base stats = 5 + item bonuses!
    const activeHairBonus = AVATAR_OPTIONS.hair.find(h => h.name === newAvatar.hair)?.bonus || { strength: 0, agility: 0, intelligence: 0, hacking: 0 };
    const activeImplantBonus = AVATAR_OPTIONS.implant.find(i => i.name === newAvatar.implant)?.bonus || { strength: 0, agility: 0, intelligence: 0, hacking: 0 };
    const activeClothingBonus = AVATAR_OPTIONS.clothing.find(c => c.name === newAvatar.clothing)?.bonus || { strength: 0, agility: 0, intelligence: 0, hacking: 0 };

    const baselineStats = profile.baseStats || {
      strength: 5,
      agility: 5,
      intelligence: 5,
      hacking: 5
    };

    const newStats = {
      strength: baselineStats.strength + activeHairBonus.strength + activeImplantBonus.strength + activeClothingBonus.strength,
      agility: baselineStats.agility + activeHairBonus.agility + activeImplantBonus.agility + activeClothingBonus.agility,
      intelligence: baselineStats.intelligence + activeHairBonus.intelligence + activeImplantBonus.intelligence + activeClothingBonus.intelligence,
      hacking: baselineStats.hacking + activeHairBonus.hacking + activeImplantBonus.hacking + activeClothingBonus.hacking
    };

    try {
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        avatar: newAvatar,
        stats: newStats
      }, { merge: true });

      await addDoc(collection(db, 'world_logs'), {
        message: `${profile.username} recalibrated cognitive micro-elements: Hair[${newAvatar.hair.replace(/_/g, ' ')}], Augments updated.`,
        type: 'info',
        timestamp: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, 'update', `users/${user.uid}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-white/20 text-[10px] uppercase tracking-widest border-b border-white/5 pb-2">
        Neural_Micro_Recalibration :: core_avatar
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Selector list */}
        <div className="lg:col-span-8 space-y-6">
          {(Object.keys(AVATAR_OPTIONS) as Array<keyof typeof AVATAR_OPTIONS>).map((category) => {
            const activeVal = category === 'hair' ? currentHair : category === 'implant' ? currentImplant : currentClothing;
            return (
              <div key={category} className="space-y-3">
                <h3 className="text-xs font-bold text-white/50 uppercase tracking-[0.2em]">{category}_augmentations</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {AVATAR_OPTIONS[category].map((opt) => {
                    const isActive = opt.name === activeVal;
                    return (
                      <button
                        key={opt.name}
                        onClick={() => handleUpdateConfig(category, opt.name)}
                        className={`text-left p-4 border rounded relative flex flex-col justify-between h-20 transition-all ${
                          isActive
                            ? 'bg-neon-magenta/15 border-neon-magenta text-white shadow-[0_0_12px_rgba(255,0,85,0.15)]'
                            : 'bg-white/5 border-white/10 hover:border-white/30 text-white/40 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex justify-between items-center w-full">
                          <span className={`text-xs font-bold ${isActive ? 'text-neon-magenta' : 'text-white/80'}`}>
                            {opt.name.replace(/_/g, ' ')}
                          </span>
                          {isActive && <div className="w-1.5 h-1.5 rounded-full bg-neon-magenta animate-ping" />}
                        </div>
                        <p className={`text-[9px] font-mono leading-none ${isActive ? 'text-white/60' : 'text-white/20'}`}>
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Dynamic ASCII character preview */}
        <div className="lg:col-span-4 bg-black border border-white/10 p-6 rounded-lg flex flex-col justify-between">
          <div className="space-y-6">
            <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest block border-b border-white/10 pb-2">
              Operator_Schematic_Stream
            </span>

            {/* Retro terminal character wireframe */}
            <div className="font-mono text-[9px] leading-tight text-center bg-black border border-white/5 p-4 py-8 rounded flex items-center justify-center min-h-[160px] relative">
              <div className="text-left font-mono space-y-1 block max-w-xs text-shading text-white/30 truncate">
                <pre className="text-neon-cyan leading-none text-[8px]">
                  {`      ,-""""""""-.\n     /     _ _    \\\n    /    /\` ' \`\\   \\\n    |   | _ . _ |  |\n    |   | (o)(o) | |\n    |   |   \\/   | |\n     \\   \\ '--' /  /\n      \`-. \`""""\` .-\'\n         \`------\`\n`}
                </pre>
                <div className="text-center font-bold text-white text-[10px] uppercase border-t border-white/5 pt-3 mt-4 text-shadow-blue text-neon-cyan">
                  {currentClothing.replace(/_/g, ' ')}
                </div>
              </div>
            </div>

            {/* Equipped stat effects summary */}
            <div className="space-y-2 border-t border-white/5 pt-4">
              <span className="text-[8px] font-bold text-white/20 uppercase tracking-widest">Active Stats Summary</span>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-white/60 uppercase">
                <div className="flex justify-between p-1.5 bg-white/5 border border-white/5 rounded">
                  <span>Strength:</span>
                  <span className="text-neon-magenta font-bold">{profile.stats.strength}</span>
                </div>
                <div className="flex justify-between p-1.5 bg-white/5 border border-white/5 rounded">
                  <span>Agility:</span>
                  <span className="text-[#00FF99] font-bold">{profile.stats.agility}</span>
                </div>
                <div className="flex justify-between p-1.5 bg-white/5 border border-white/5 rounded">
                  <span>Logic:</span>
                  <span className="text-neon-cyan font-bold">{profile.stats.intelligence}</span>
                </div>
                <div className="flex justify-between p-1.5 bg-white/5 border border-white/5 rounded">
                  <span>Hacking:</span>
                  <span className="text-neon-yellow font-bold">{profile.stats.hacking}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-[8px] font-mono text-white/20 text-center uppercase tracking-tighter pt-6 border-t border-white/5">
            Microchip Recalibrated via REDLINE OS Core
          </div>
        </div>
      </div>
    </div>
  );
}
