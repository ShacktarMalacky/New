export interface Stats {
  strength: number;
  agility: number;
  intelligence: number;
  hacking: number;
}

export interface UserProfile {
  uid: string;
  username: string;
  credits: number;
  level: number;
  experience: number;
  clanId?: string;
  avatar?: {
    hair: string;
    implant: string;
    clothing: string;
  };
  stats: Stats;
  baseStats?: Stats;
  // --- ETERNITY ENGINE EXTENSIONS ---
  dirtyCredits?: number;
  influence?: number;
  mindLink?: number;
  policeHeat?: number;
  currentLoc?: string;
  fleetCount?: number;
  landsCount?: number;
  buildingsCount?: number;
  activeLaws?: string[];
  stocksOwned?: Record<string, number>;
  hackingSuccesses?: number;
}

export type MissionType = 'combat' | 'hacking' | 'courier';

export interface Mission {
  id: string;
  title: string;
  description: string;
  reward: number;
  difficulty: number;
  type: MissionType;
}

export type LogType = 'info' | 'alert' | 'combat';

export interface WorldLog {
  id: string;
  message: string;
  type: LogType;
  timestamp: any;
}

export interface Clan {
  id: string;
  name: string;
  description: string;
  leaderId: string;
  members: string[];
  bank: number;
  hubLevel: number;
  updatedAt: any;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: any;
  clanId?: string;
}
