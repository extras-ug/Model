export type AppTab = 'home' | 'elijah' | 'upload' | 'services' | 'profile';
export type ServiceTab = 'banking' | 'save' | 'loans' | 'ads' | 'studio';

export type ReelCategory = 'Creative' | 'Banking' | 'Chemistry' | 'Tech Lab' | 'Lifestyle';
export type AccentPalette = 'cyan-rose' | 'emerald-teal' | 'amber-violet' | 'indigo-sky';
export type ReelVisibility = 'public' | 'private';

export interface UserProfile {
  uid: string;
  elijahId: string;
  email: string;
  displayName: string;
  handle?: string;
  bio?: string;
  photoURL?: string;
}

export interface WalletAccount {
  uid: string;
  elijahId: string;
  balance: number;
  currency: 'USD';
  lastTransferId?: string;
  updatedAt?: unknown;
}

export interface TransferRecord {
  id: string;
  senderUid: string;
  senderElijahId: string;
  recipientUid: string;
  recipientElijahId: string;
  recipientName: string;
  participants: string[];
  amount: number;
  note: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export interface Reel {
  id: string;
  authorUid: string;
  authorName: string;
  authorHandle?: string;
  authorPhoto?: string;
  title: string;
  caption: string;
  hashtags?: string;
  audioTrack?: string;
  category: ReelCategory;
  accentPalette: AccentPalette;
  mediaUrl?: string;
  visibility: ReelVisibility;
  likesCount: number;
  commentsCount: number;
  bookmarksCount?: number;
  sharesCount: number;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export interface ReelComment {
  id: string;
  reelId: string;
  authorUid: string;
  authorName: string;
  authorPhoto?: string;
  text: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export type LabWorkspaceType = 'creative-studio' | 'chemistry-lab' | 'tech-lab';

export interface LabWorkspace {
  id: string;
  ownerUid: string;
  type: LabWorkspaceType;
  title: string;
  summary: string;
  details: Record<string, string | number | boolean>;
  createdAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface DirectoryEntry {
  elijahId: string;
  uid: string;
  displayName: string;
  photoURL?: string;
}

export interface FollowEdge {
  id: string;
  followerUid: string;
  targetUid: string;
}
