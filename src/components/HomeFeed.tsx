import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Music,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  addReelComment,
  deleteReel,
  deriveHandle,
  formatTimestamp,
  incrementReelShare,
  PALETTE_STYLES,
  seedStarterReels,
  toggleFollowAuthor,
  toggleReelBookmark,
  toggleReelLike,
} from '../services/elijahData';
import type { FollowEdge, Reel, ReelComment, UserProfile } from '../types';

interface HomeFeedProps {
  profile: UserProfile;
  onOpenUpload: () => void;
}

function isVideoUrl(url?: string): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url) || url.startsWith('blob:');
}

export function HomeFeed({ profile, onOpenUpload }: HomeFeedProps) {
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedMode, setFeedMode] = useState<'forYou' | 'following'>('forYou');
  const [muted, setMuted] = useState(true);
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});

  const [activeCommentReel, setActiveCommentReel] = useState<Reel | null>(null);
  const [comments, setComments] = useState<ReelComment[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [shareFeedbackId, setShareFeedbackId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(32);

  const scrollerRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to public reels feed
  useEffect(() => {
    const path = 'reels';
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as Reel);
        items.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setReels(items);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, []);

  // Subscribe to creator follows
  useEffect(() => {
    const path = 'follows';
    const q = query(
      collection(db, path),
      where('followerUid', '==', profile.uid),
      limit(50),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: Record<string, boolean> = {};
        for (const d of snapshot.docs) {
          const edge = d.data() as FollowEdge;
          next[edge.targetUid] = true;
        }
        setFollowingMap(next);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [profile.uid]);

  // Check liked and bookmarked state
  useEffect(() => {
    let cancelled = false;
    async function checkMarkers() {
      const results = await Promise.all(
        reels.slice(0, 30).map(async (reel) => {
          try {
            const [likeSnap, bmSnap] = await Promise.all([
              getDoc(doc(db, 'reels', reel.id, 'likes', profile.uid)),
              getDoc(doc(db, 'reels', reel.id, 'bookmarks', profile.uid)),
            ]);
            return { id: reel.id, liked: likeSnap.exists(), bookmarked: bmSnap.exists() };
          } catch {
            return { id: reel.id, liked: false, bookmarked: false };
          }
        }),
      );
      if (!cancelled) {
        const nextLikes: Record<string, boolean> = {};
        const nextBookmarks: Record<string, boolean> = {};
        for (const r of results) {
          nextLikes[r.id] = r.liked;
          nextBookmarks[r.id] = r.bookmarked;
        }
        setLikedIds(nextLikes);
        setBookmarkedIds(nextBookmarks);
      }
    }
    if (reels.length > 0) {
      void checkMarkers();
    }
    return () => {
      cancelled = true;
    };
  }, [reels, profile.uid]);

  // Subscribe to comments when drawer open
  useEffect(() => {
    if (!activeCommentReel) {
      setComments([]);
      return;
    }
    const path = `reels/${activeCommentReel.id}/comments`;
    const q = query(collection(db, path), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as ReelComment);
        list.sort((a, b) => (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0));
        setComments(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [activeCommentReel]);

  const displayedReels = useMemo(() => {
    let list = reels;
    if (feedMode === 'following') {
      list = list.filter(
        (r) => r.authorUid === profile.uid || Boolean(followingMap[r.authorUid]),
      );
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.caption.toLowerCase().includes(q) ||
          (r.hashtags || '').toLowerCase().includes(q) ||
          (r.authorHandle || '').toLowerCase().includes(q) ||
          r.authorName.toLowerCase().includes(q),
      );
    }
    return list;
  }, [reels, feedMode, followingMap, profile.uid, searchQuery]);

  // Subtle playback progress animation for active reel
  useEffect(() => {
    const activeReel = displayedReels[activeIndex];
    if (activeReel && pausedMap[activeReel.id]) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.2));
    }, 150);
    return () => window.clearInterval(timer);
  }, [activeIndex, displayedReels, pausedMap]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      setProgress(0);
    }
  };

  const scrollToIndex = (targetIdx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(displayedReels.length - 1, targetIdx));
    el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
  };

  const handleToggleLike = async (reel: Reel) => {
    const currentlyLiked = Boolean(likedIds[reel.id]);
    setLikedIds((prev) => ({ ...prev, [reel.id]: !currentlyLiked }));
    try {
      await toggleReelLike(reel.id, profile.uid, currentlyLiked, reel.likesCount);
    } catch (error) {
      setLikedIds((prev) => ({ ...prev, [reel.id]: currentlyLiked }));
      console.error(error);
    }
  };

  const handleToggleBookmark = async (reel: Reel) => {
    const currentlyBookmarked = Boolean(bookmarkedIds[reel.id]);
    setBookmarkedIds((prev) => ({ ...prev, [reel.id]: !currentlyBookmarked }));
    try {
      await toggleReelBookmark(
        reel.id,
        profile.uid,
        currentlyBookmarked,
        reel.bookmarksCount ?? 0,
      );
    } catch (error) {
      setBookmarkedIds((prev) => ({ ...prev, [reel.id]: currentlyBookmarked }));
      console.error(error);
    }
  };

  const handleFollow = async (targetUid: string) => {
    const current = Boolean(followingMap[targetUid]);
    setFollowingMap((prev) => ({ ...prev, [targetUid]: !current }));
    try {
      await toggleFollowAuthor(profile.uid, targetUid, current);
    } catch (error) {
      setFollowingMap((prev) => ({ ...prev, [targetUid]: current }));
      console.error(error);
    }
  };

  const handleShare = async (reel: Reel) => {
    setShareFeedbackId(reel.id);
    setTimeout(() => setShareFeedbackId((curr) => (curr === reel.id ? null : curr)), 1600);
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${window.location.origin}/?reel=${reel.id}`);
      }
      await incrementReelShare(reel.id, reel.sharesCount);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentReel || !commentDraft.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      await addReelComment(
        activeCommentReel.id,
        profile,
        commentDraft,
        activeCommentReel.commentsCount,
      );
      setCommentDraft('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSeedStarters = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      await seedStarterReels(profile);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="relative h-[calc(100dvh-64px)] lg:h-dvh w-full flex items-center justify-center bg-[#05060A]">
      {/* Theater Stage Container (Full-screen on mobile, crisp 9:16 cinema frame on desktop) */}
      <div className="relative h-full w-full lg:h-[min(860px,calc(100dvh-32px))] lg:w-[min(440px,100%)] lg:rounded-3xl lg:border lg:border-white/10 lg:shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden bg-[#080A11]">
        {/* Top Overlay Bar: Mute | Following / For You | Search */}
        <header className="absolute top-0 left-0 right-0 z-30 px-4 pt-3 pb-6 bg-gradient-to-b from-black/65 via-black/25 to-transparent flex items-center justify-between gap-3 pointer-events-none">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="pointer-events-auto h-11 w-11 rounded-full bg-black/35 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/55 transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <nav
            aria-label="Feed tabs"
            className="pointer-events-auto flex items-center gap-6"
          >
            <button
              type="button"
              onClick={() => setFeedMode('following')}
              className={`relative py-2 text-[15px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                feedMode === 'following' ? 'text-white' : 'text-white/65 hover:text-white'
              }`}
            >
              <span>Following</span>
              {feedMode === 'following' && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-[3px] w-7 rounded-full bg-rose-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setFeedMode('forYou')}
              className={`relative py-2 text-[15px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                feedMode === 'forYou' ? 'text-white' : 'text-white/65 hover:text-white'
              }`}
            >
              <span>For You</span>
              {feedMode === 'forYou' && (
                <span className="absolute left-1/2 -translate-x-1/2 bottom-0 h-[3px] w-7 rounded-full bg-rose-500" />
              )}
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search reels"
            className="pointer-events-auto h-11 w-11 rounded-full bg-black/35 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/55 transition-colors cursor-pointer"
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </header>

        {/* Expandable Search Bar Overlay */}
        {searchOpen && (
          <div className="absolute top-16 left-4 right-4 z-30">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search captions, #hashtags, or @handles..."
              autoFocus
              className="w-full min-h-[44px] px-4 rounded-2xl bg-black/75 backdrop-blur-md border border-white/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-white/50"
            />
          </div>
        )}

        {/* Feed Body */}
        {loading ? (
          <div className="h-full w-full flex items-center justify-center bg-[#080A11]">
            <div className="h-10 w-10 rounded-full border-2 border-white/20 border-t-rose-500 animate-spin" />
          </div>
        ) : displayedReels.length === 0 ? (
          /* Showcase Reel + Prompt when empty */
          <div className="relative h-full w-full overflow-hidden">
            <img
              src="/src/assets/images/reel_crimson_blossom_1796978640953.jpg"
              alt="Golden hour macro blossoms"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/30"
            />
            <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 z-20 rounded-2xl bg-black/60 backdrop-blur-md border border-white/15 p-5 text-center space-y-3">
              <p className="text-sm font-semibold text-white">
                {feedMode === 'following'
                  ? 'No reels from followed creators yet'
                  : 'Your live Reels feed is ready'}
              </p>
              <p className="text-xs text-slate-300">
                {feedMode === 'following'
                  ? 'Switch to For You or follow creators to populate this feed.'
                  : 'Load starter reels to interact with likes, comments, and saves, or publish your own.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {reels.length === 0 && (
                  <button
                    type="button"
                    onClick={handleSeedStarters}
                    disabled={seeding}
                    className="min-h-[44px] px-5 rounded-xl bg-white text-[#080A11] text-xs font-semibold hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? 'Loading...' : 'Load Starter Reels'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="min-h-[44px] px-5 rounded-xl bg-white/15 text-white text-xs font-semibold hover:bg-white/25 transition-colors cursor-pointer"
                >
                  + Upload Reel
                </button>
              </div>
            </div>

            <div className="absolute left-4 right-16 bottom-6 z-10 space-y-1.5 opacity-90">
              <p className="text-[15px] font-bold text-white">
                {deriveHandle(profile.displayName, profile.email)}
              </p>
              <p className="text-sm text-white/95">
                Golden hour macro blossoms moving in slow breeze.
              </p>
              <p className="text-xs font-medium text-sky-400">
                #cinematography &nbsp; #elijah &nbsp; #nightshift
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 backdrop-blur-md text-xs text-white">
                <Music className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>Midnight Synthwave</span>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="h-full w-full overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar"
          >
            {displayedReels.map((reel, idx) => {
              const liked = Boolean(likedIds[reel.id]);
              const bookmarked = Boolean(bookmarkedIds[reel.id]);
              const isPaused = Boolean(pausedMap[reel.id]);
              const isOwn = reel.authorUid === profile.uid;
              const isFollowing = Boolean(followingMap[reel.authorUid]);
              const handle = reel.authorHandle || deriveHandle(reel.authorName);
              const gradient = PALETTE_STYLES[reel.accentPalette] || PALETTE_STYLES['cyan-rose'];
              const authorInitial = (reel.authorName || 'E').slice(0, 1).toUpperCase();

              return (
                <section
                  key={reel.id}
                  aria-label={reel.title}
                  className="relative h-full w-full snap-start snap-always overflow-hidden select-none"
                >
                  {/* Visual / Video Stage */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={isPaused ? 'Resume reel' : 'Pause reel'}
                    onClick={() =>
                      setPausedMap((prev) => ({ ...prev, [reel.id]: !prev[reel.id] }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        setPausedMap((prev) => ({ ...prev, [reel.id]: !prev[reel.id] }));
                      }
                    }}
                    className={`relative h-full w-full bg-gradient-to-br ${gradient} cursor-pointer`}
                  >
                    {reel.mediaUrl ? (
                      isVideoUrl(reel.mediaUrl) ? (
                        <video
                          src={reel.mediaUrl}
                          autoPlay
                          loop
                          playsInline
                          muted={muted}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={reel.mediaUrl}
                          alt={reel.title}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover transition-transform duration-[12000ms] ease-out ${
                            idx === activeIndex && !isPaused ? 'scale-105' : 'scale-100'
                          }`}
                        />
                      )
                    ) : null}

                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35"
                    />

                    {isPaused && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="h-16 w-16 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center">
                          <Play className="h-7 w-7 text-white fill-white ml-0.5" aria-hidden="true" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Vertical Action Rail */}
                  <div className="absolute right-3 bottom-5 z-20 flex flex-col items-center gap-4">
                    {/* Avatar + Follow */}
                    <div className="relative mb-1">
                      <div className="h-12 w-12 rounded-full p-[2px] bg-gradient-to-br from-[#3BB3C3] via-[#A93C73] to-[#EA284C]">
                        {reel.authorPhoto ? (
                          <img
                            src={reel.authorPhoto}
                            alt={reel.authorName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full rounded-full object-cover bg-[#080A11]"
                          />
                        ) : (
                          <div className="h-full w-full rounded-full bg-[#1C2733] flex items-center justify-center text-base font-semibold text-white">
                            {authorInitial}
                          </div>
                        )}
                      </div>

                      {!isOwn && (
                        <button
                          type="button"
                          onClick={() => void handleFollow(reel.authorUid)}
                          aria-label={isFollowing ? `Unfollow ${handle}` : `Follow ${handle}`}
                          className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center shadow-md cursor-pointer transition-colors ${
                            isFollowing
                              ? 'bg-emerald-500 text-white'
                              : 'bg-rose-500 text-white hover:bg-rose-400'
                          }`}
                        >
                          {isFollowing ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Like */}
                    <button
                      type="button"
                      onClick={() => void handleToggleLike(reel)}
                      aria-label={liked ? 'Unlike reel' : 'Like reel'}
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white cursor-pointer active:scale-90 transition-transform"
                    >
                      <Heart
                        className={`h-7 w-7 drop-shadow ${
                          liked ? 'fill-rose-500 text-rose-500' : 'text-white'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold tabular-nums drop-shadow">
                        {reel.likesCount}
                      </span>
                    </button>

                    {/* Comment */}
                    <button
                      type="button"
                      onClick={() => setActiveCommentReel(reel)}
                      aria-label="Open comments"
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white cursor-pointer active:scale-90 transition-transform"
                    >
                      <MessageCircle className="h-7 w-7 drop-shadow" aria-hidden="true" />
                      <span className="text-xs font-semibold tabular-nums drop-shadow">
                        {reel.commentsCount}
                      </span>
                    </button>

                    {/* Bookmark */}
                    <button
                      type="button"
                      onClick={() => void handleToggleBookmark(reel)}
                      aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark reel'}
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white cursor-pointer active:scale-90 transition-transform"
                    >
                      <Bookmark
                        className={`h-7 w-7 drop-shadow ${
                          bookmarked ? 'fill-amber-400 text-amber-400' : 'text-white'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold tabular-nums drop-shadow">
                        {reel.bookmarksCount ?? 0}
                      </span>
                    </button>

                    {/* Share */}
                    <button
                      type="button"
                      onClick={() => void handleShare(reel)}
                      aria-label="Share reel"
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 text-white cursor-pointer active:scale-90 transition-transform"
                    >
                      <Share2 className="h-7 w-7 drop-shadow" aria-hidden="true" />
                      <span className="text-xs font-semibold tabular-nums drop-shadow">
                        {shareFeedbackId === reel.id ? 'Copied' : reel.sharesCount}
                      </span>
                    </button>

                    {/* Delete if author */}
                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => void deleteReel(reel.id)}
                        aria-label={`Delete ${reel.title}`}
                        className="min-w-[40px] min-h-[40px] rounded-full bg-black/45 text-white/80 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}

                    {/* Spinning Audio Disc */}
                    <div
                      aria-hidden="true"
                      className={`h-11 w-11 rounded-full p-1 bg-gradient-to-br from-[#232734] via-[#EA284C]/60 to-[#0B0D14] border border-white/25 flex items-center justify-center ${
                        idx === activeIndex && !isPaused ? 'animate-[spin_6s_linear_infinite]' : ''
                      }`}
                    >
                      <div className="h-5 w-5 rounded-full bg-[#080A11] flex items-center justify-center">
                        <Music className="h-2.5 w-2.5 text-white" />
                      </div>
                    </div>
                  </div>

                  {/* Bottom-Left Reel Metadata */}
                  <div className="absolute left-4 right-20 bottom-5 z-20 space-y-1.5 pointer-events-none">
                    <p className="text-[15px] font-bold text-white drop-shadow">
                      {handle}
                    </p>
                    <p className="text-[14px] text-white/95 leading-snug line-clamp-2 drop-shadow">
                      {reel.caption || reel.title}
                    </p>
                    <p className="text-[13px] font-medium text-sky-400 drop-shadow truncate">
                      {reel.hashtags || `#${reel.category.toLowerCase().replace(/\s+/g, '')}  #elijah`}
                    </p>
                    <div className="pt-0.5">
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 backdrop-blur-md border border-white/10 text-xs font-medium text-white">
                        <Music className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[180px]">
                          {reel.audioTrack || 'Original Audio'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Thin Progress Bar along Bottom Edge */}
                  <div className="absolute left-0 right-0 bottom-0 z-20 h-[2.5px] bg-white/20">
                    <div
                      className="h-full bg-rose-500 transition-[width] duration-150 ease-linear"
                      style={{ width: `${idx === activeIndex ? progress : 0}%` }}
                    />
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Up / Down Reel Stepper Controls */}
      {displayedReels.length > 1 && (
        <div className="hidden lg:flex flex-col gap-3 ml-5">
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex <= 0}
            aria-label="Previous reel"
            className="h-12 w-12 rounded-full bg-[#101420] border border-white/15 text-white hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronUp className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex >= displayedReels.length - 1}
            aria-label="Next reel"
            className="h-12 w-12 rounded-full bg-[#101420] border border-white/15 text-white hover:bg-white/10 disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Comments Drawer Modal */}
      {activeCommentReel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reel comments"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#101420] border border-white/15 max-h-[85dvh] flex flex-col">
            <div className="p-4 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">
                  {activeCommentReel.title}
                </h3>
                <p className="text-xs text-slate-400 tabular-nums">
                  {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCommentReel(null)}
                aria-label="Close comments"
                className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No comments yet. Start the conversation below.
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-[#080A11] border border-white/5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white">{c.authorName}</span>
                      <span className="text-slate-500">{formatTimestamp(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-300">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSubmitComment}
              className="p-4 border-t border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                maxLength={300}
                placeholder="Write a comment..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30"
              />
              <button
                type="submit"
                disabled={!commentDraft.trim() || submittingComment}
                aria-label="Post comment"
                className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-white text-[#080A11] hover:bg-slate-200 disabled:opacity-50 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Post</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
