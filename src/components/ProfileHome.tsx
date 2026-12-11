import { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Compass,
  Copy,
  FileSpreadsheet,
  Film,
  FlaskConical,
  Heart,
  History,
  Landmark,
  LogOut,
  Megaphone,
  Pencil,
  PiggyBank,
  Trash2,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  deleteLabWorkspace,
  deleteReel,
  deriveHandle,
  formatTimestamp,
  PALETTE_STYLES,
  updateUserProfileDetails,
} from '../services/elijahData';
import type {
  FollowEdge,
  LabWorkspace,
  Reel,
  ServiceTab,
  UserProfile,
  WalletAccount,
} from '../types';

interface ProfileHomeProps {
  profile: UserProfile;
  onProfileUpdated: (next: UserProfile) => void;
  onOpenService: (service: ServiceTab) => void;
  onOpenElijahLab: () => void;
  onOpenUpload: () => void;
  onLogout: () => void;
}

export function ProfileHome({
  profile,
  onProfileUpdated,
  onOpenService,
  onOpenElijahLab,
  onOpenUpload,
  onLogout,
}: ProfileHomeProps) {
  const [publicReels, setPublicReels] = useState<Reel[]>([]);
  const [myReels, setMyReels] = useState<Reel[]>([]);
  const [likedReels, setLikedReels] = useState<Reel[]>([]);
  const [bookmarkedReels, setBookmarkedReels] = useState<Reel[]>([]);
  const [followingCount, setFollowingCount] = useState(0);
  const [workspaces, setWorkspaces] = useState<LabWorkspace[]>([]);
  const [wallet, setWallet] = useState<WalletAccount | null>(null);

  const [activeSubTab, setActiveSubTab] = useState<'videos' | 'liked' | 'saved'>('videos');
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftHandle, setDraftHandle] = useState(
    profile.handle || deriveHandle(profile.displayName, profile.email),
  );
  const [draftBio, setDraftBio] = useState(
    profile.bio || 'Creating reels, studio mixes & lab prototypes on Elijah',
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [copied, setCopied] = useState(false);

  // My Reels live listener
  useEffect(() => {
    const path = 'reels';
    const q = query(collection(db, path), where('authorUid', '==', profile.uid), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as Reel);
        items.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setMyReels(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [profile.uid]);

  // Public reels for Liked/Saved lookup
  useEffect(() => {
    const path = 'reels';
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setPublicReels(snapshot.docs.map((d) => d.data() as Reel));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, []);

  // Resolve Liked & Bookmarked reels
  useEffect(() => {
    let cancelled = false;
    async function resolveMarkers() {
      const checks = await Promise.all(
        publicReels.slice(0, 30).map(async (reel) => {
          try {
            const [likeSnap, bmSnap] = await Promise.all([
              getDoc(doc(db, 'reels', reel.id, 'likes', profile.uid)),
              getDoc(doc(db, 'reels', reel.id, 'bookmarks', profile.uid)),
            ]);
            return { reel, liked: likeSnap.exists(), bookmarked: bmSnap.exists() };
          } catch {
            return { reel, liked: false, bookmarked: false };
          }
        }),
      );
      if (!cancelled) {
        setLikedReels(checks.filter((c) => c.liked).map((c) => c.reel));
        setBookmarkedReels(checks.filter((c) => c.bookmarked).map((c) => c.reel));
      }
    }
    if (publicReels.length > 0) {
      void resolveMarkers();
    }
    return () => {
      cancelled = true;
    };
  }, [publicReels, profile.uid]);

  // Following count listener
  useEffect(() => {
    const path = 'follows';
    const q = query(collection(db, path), where('followerUid', '==', profile.uid), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setFollowingCount(snapshot.docs.map((d) => d.data() as FollowEdge).length);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [profile.uid]);

  // Saved Lab Workspaces listener
  useEffect(() => {
    const path = 'labWorkspaces';
    const q = query(collection(db, path), where('ownerUid', '==', profile.uid), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as LabWorkspace);
        items.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
        setWorkspaces(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [profile.uid]);

  // Wallet balance listener
  useEffect(() => {
    const path = `wallets/${profile.uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'wallets', profile.uid),
      (snap) => {
        if (snap.exists()) {
          setWallet(snap.data() as WalletAccount);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      },
    );
    return unsubscribe;
  }, [profile.uid]);

  const totalLikesReceived = useMemo(
    () => myReels.reduce((acc, r) => acc + (r.likesCount || 0), 0),
    [myReels],
  );

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.elijahId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      const updated = await updateUserProfileDetails(profile.uid, {
        displayName: draftName,
        handle: draftHandle,
        bio: draftBio,
      });
      onProfileUpdated({
        ...profile,
        ...updated,
      });
      setEditOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const initials = (profile.displayName || profile.email || 'E').slice(0, 1).toUpperCase();
  const handle = profile.handle || deriveHandle(profile.displayName, profile.email);
  const bio = profile.bio || 'Creating reels, studio mixes & lab prototypes on Elijah';
  const balanceText = `$${(wallet?.balance ?? 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const bankTiles: Array<{
    id: ServiceTab;
    label: string;
    icon: typeof Landmark;
    iconColor: string;
  }> = [
    { id: 'banking', label: 'Bank', icon: Landmark, iconColor: 'text-sky-400' },
    { id: 'save', label: 'Save', icon: PiggyBank, iconColor: 'text-emerald-400' },
    { id: 'loans', label: 'Loans', icon: FileSpreadsheet, iconColor: 'text-amber-400' },
    { id: 'ads', label: 'Ads', icon: Megaphone, iconColor: 'text-rose-400' },
    { id: 'studio', label: 'Studio', icon: Compass, iconColor: 'text-indigo-400' },
  ];

  const renderReelGrid = (list: Reel[], emptyText: string, allowDelete: boolean) => {
    if (list.length === 0) {
      return (
        <div className="rounded-2xl bg-[#101420] border border-white/10 p-8 text-center space-y-3">
          <p className="text-sm font-medium text-white">{emptyText}</p>
          <button
            type="button"
            onClick={onOpenUpload}
            className="min-h-[44px] px-5 rounded-xl bg-white text-[#080A11] text-xs font-semibold hover:bg-slate-200 cursor-pointer"
          >
            + Upload Reel
          </button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
        {list.map((reel) => (
          <div
            key={reel.id}
            className="relative aspect-[9/13] rounded-xl overflow-hidden bg-[#101420] border border-white/10"
          >
            <div
              className={`absolute inset-0 bg-gradient-to-br ${
                PALETTE_STYLES[reel.accentPalette] || PALETTE_STYLES['cyan-rose']
              }`}
            >
              {reel.mediaUrl ? (
                <img
                  src={reel.mediaUrl}
                  alt={reel.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/35"
            />
            {allowDelete && (
              <button
                type="button"
                onClick={() => void deleteReel(reel.id)}
                aria-label={`Delete ${reel.title}`}
                className="absolute top-2 right-2 z-10 h-8 w-8 rounded-full bg-black/55 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <div className="absolute inset-x-2.5 bottom-2.5 z-10">
              <p className="text-xs font-medium text-white line-clamp-2 leading-snug">
                {reel.caption || reel.title}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
      {/* Top Profile Bar */}
      <header className="flex items-center justify-between gap-4">
        <span className="text-base sm:text-lg font-semibold text-white truncate">{handle}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenService('banking')}
            aria-label="Banking and transfer history"
            className="h-11 w-11 rounded-xl text-sky-400 hover:bg-white/5 flex items-center justify-center cursor-pointer"
          >
            <History className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftName(profile.displayName);
              setDraftHandle(handle);
              setDraftBio(bio);
              setEditOpen(true);
            }}
            aria-label="Edit profile"
            className="h-11 w-11 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 flex items-center justify-center cursor-pointer"
          >
            <Pencil className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="h-11 w-11 rounded-xl text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Centered Avatar, Name, Bio, Stats, Edit Profile */}
      <section className="flex flex-col items-center text-center space-y-4">
        <div className="h-20 w-20 rounded-full p-[2px] bg-white/75 shadow-lg">
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <div className="h-full w-full rounded-full bg-gradient-to-br from-[#D9466E] via-[#915E9E] to-[#4AC2CE] flex items-center justify-center text-3xl font-semibold text-white">
              {initials}
            </div>
          )}
        </div>

        <div className="space-y-1.5 max-w-md">
          <h1 className="text-xl font-semibold text-white">{profile.displayName}</h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{bio}</p>
          <div className="flex items-center justify-center gap-2 pt-0.5">
            <span className="text-xs font-mono text-slate-400">{profile.elijahId}</span>
            <button
              type="button"
              onClick={handleCopyId}
              className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-8 pt-1">
          <div>
            <p className="text-lg font-semibold text-white tabular-nums">{followingCount}</p>
            <p className="text-xs text-slate-400">Following</p>
          </div>
          <div>
            <p className="text-lg font-semibold text-white tabular-nums">{myReels.length}</p>
            <p className="text-xs text-slate-400">Reels</p>
          </div>
          <div>
            <p className="text-lg font-semibold text-white tabular-nums">
              {totalLikesReceived}
            </p>
            <p className="text-xs text-slate-400">Likes</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDraftName(profile.displayName);
            setDraftHandle(handle);
            setDraftBio(bio);
            setEditOpen(true);
          }}
          className="min-h-[44px] px-6 rounded-2xl bg-[#101420] border border-white/15 hover:border-white/30 text-sm font-medium text-white flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Pencil className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <span>Edit Profile</span>
        </button>
      </section>

      {/* Elijah Bank Wallet Card */}
      <section
        aria-label="Elijah Bank Wallet"
        className="rounded-2xl bg-[#101420] border border-white/10 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-300">Elijah Bank Wallet</span>
          <span className="text-lg sm:text-xl font-semibold text-emerald-400 tabular-nums">
            {balanceText}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {bankTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onOpenService(tile.id)}
                className="min-h-[64px] py-2.5 px-1 rounded-xl bg-[#171C2B] hover:bg-[#1E2538] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Icon className={`h-4 w-4 ${tile.iconColor}`} aria-hidden="true" />
                <span className="text-[11px] font-medium text-slate-200 whitespace-nowrap">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3-Tab Switcher: Videos | Liked | Saved */}
      <section className="space-y-4">
        <div
          role="tablist"
          aria-label="Profile media tabs"
          className="grid grid-cols-3 border-b border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'videos'}
            onClick={() => setActiveSubTab('videos')}
            className={`min-h-[52px] pb-2 flex flex-col items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
              activeSubTab === 'videos'
                ? 'border-rose-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Film className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium">Videos</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'liked'}
            onClick={() => setActiveSubTab('liked')}
            className={`min-h-[52px] pb-2 flex flex-col items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
              activeSubTab === 'liked'
                ? 'border-rose-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium">Liked</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'saved'}
            onClick={() => setActiveSubTab('saved')}
            className={`min-h-[52px] pb-2 flex flex-col items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
              activeSubTab === 'saved'
                ? 'border-rose-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium">Saved</span>
          </button>
        </div>

        {activeSubTab === 'videos' &&
          renderReelGrid(myReels, "You haven't uploaded any reels yet", true)}

        {activeSubTab === 'liked' &&
          renderReelGrid(likedReels, 'No liked reels yet', false)}

        {activeSubTab === 'saved' && (
          <div className="space-y-6">
            {bookmarkedReels.length > 0 &&
              renderReelGrid(bookmarkedReels, '', false)}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Saved Lab & Studio Workspaces</h2>
                <span className="text-xs text-slate-400 tabular-nums">{workspaces.length}</span>
              </div>

              {workspaces.length === 0 ? (
                <div className="rounded-2xl bg-[#101420] border border-white/10 p-6 text-center space-y-3">
                  <p className="text-xs text-slate-400">
                    No saved Creative Studio or Chemistry & Tech Lab workspaces yet.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenElijahLab}
                    className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Elijah Lab</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {workspaces.map((ws) => {
                    const isStudio = ws.type === 'creative-studio';
                    const typeLabel = isStudio
                      ? 'Creative Studio'
                      : ws.type === 'chemistry-lab'
                        ? 'Chemistry Lab'
                        : 'Tech Lab';

                    return (
                      <div
                        key={ws.id}
                        className="rounded-2xl bg-[#101420] border border-white/10 p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs text-slate-400">
                            {typeLabel} · {formatTimestamp(ws.updatedAt)}
                          </p>
                          <p className="text-sm font-semibold text-white truncate">{ws.title}</p>
                          <p className="text-xs text-slate-400 truncate">{ws.summary}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => (isStudio ? onOpenService('studio') : onOpenElijahLab())}
                            aria-label={`Open ${ws.title}`}
                            className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                          >
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteLabWorkspace(ws.id)}
                            aria-label={`Delete ${ws.title}`}
                            className="h-9 w-9 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-white/5 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md rounded-2xl bg-[#101420] border border-white/15 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Edit Profile</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile"
                className="h-10 w-10 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-name" className="text-xs font-medium text-slate-300">
                Display Name
              </label>
              <input
                id="edit-name"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={120}
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white focus:outline-none focus:border-white/30"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-handle" className="text-xs font-medium text-slate-300">
                Handle
              </label>
              <input
                id="edit-handle"
                type="text"
                value={draftHandle}
                onChange={(e) => setDraftHandle(e.target.value)}
                maxLength={64}
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white focus:outline-none focus:border-white/30"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-bio" className="text-xs font-medium text-slate-300">
                Bio
              </label>
              <textarea
                id="edit-bio"
                rows={3}
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                maxLength={200}
                className="w-full p-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white resize-none focus:outline-none focus:border-white/30"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full min-h-[46px] rounded-xl bg-white text-[#080A11] hover:bg-slate-200 text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
