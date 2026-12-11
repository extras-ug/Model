import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AccentPalette,
  DirectoryEntry,
  LabWorkspaceType,
  ReelCategory,
  ReelVisibility,
  UserProfile,
} from '../types';

function makeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function deriveElijahId(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (clean.slice(0, 6) || 'USER01').padEnd(6, 'X');
  return `ELJ-${suffix}`;
}

export function deriveHandle(displayName: string, email?: string): string {
  const source = displayName || email?.split('@')[0] || 'elijah';
  const slug = source
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `@${slug || 'elijah_member'}`;
}

export async function ensureUserAccountSetup(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const existingSnap = await getDoc(userRef);
    const email = (user.email || 'user@elijah.app').slice(0, 320);
    const displayName = (user.displayName || 'Elijah Member').slice(0, 120);
    const photoURL = user.photoURL ? user.photoURL.slice(0, 512) : undefined;

    let elijahId = deriveElijahId(user.uid);
    if (existingSnap.exists()) {
      const data = existingSnap.data();
      const hasElijahId = typeof data.elijahId === 'string' && data.elijahId.length >= 4;
      if (hasElijahId) {
        elijahId = data.elijahId;
      }
      await setDoc(
        userRef,
        {
          ...(hasElijahId ? {} : { elijahId }),
          email,
          displayName,
          ...(photoURL ? { photoURL } : {}),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        elijahId,
        email,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const dirRef = doc(db, 'directory', elijahId);
    const dirSnap = await getDoc(dirRef);
    if (!dirSnap.exists()) {
      await setDoc(dirRef, {
        elijahId,
        uid: user.uid,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        dirRef,
        {
          displayName,
          ...(photoURL ? { photoURL } : {}),
        },
        { merge: true },
      );
    }

    const walletRef = doc(db, 'wallets', user.uid);
    const walletSnap = await getDoc(walletRef);
    if (!walletSnap.exists()) {
      await setDoc(walletRef, {
        uid: user.uid,
        elijahId,
        balance: 1000,
        currency: 'USD',
        updatedAt: serverTimestamp(),
      });
    }

    let savedHandle = deriveHandle(displayName, email);
    let savedBio = 'Creating reels, studio mixes & lab prototypes on Elijah';
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      if (typeof existingData.handle === 'string' && existingData.handle.trim()) {
        savedHandle = existingData.handle;
      }
      if (typeof existingData.bio === 'string' && existingData.bio.trim()) {
        savedBio = existingData.bio;
      }
    }

    return {
      uid: user.uid,
      elijahId,
      email,
      displayName,
      handle: savedHandle,
      bio: savedBio,
      photoURL,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  updates: { displayName: string; handle: string; bio: string },
): Promise<{ displayName: string; handle: string; bio: string }> {
  const path = `users/${uid}`;
  const cleanName = updates.displayName.trim().slice(0, 120) || 'Elijah Member';
  const rawHandle = updates.handle.trim().replace(/\s+/g, '_');
  const cleanHandle = (rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`).slice(0, 64);
  const cleanBio = updates.bio.trim().slice(0, 200);

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      handle: cleanHandle,
      bio: cleanBio,
      updatedAt: serverTimestamp(),
    });
    return { displayName: cleanName, handle: cleanHandle, bio: cleanBio };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createReel(
  profile: UserProfile,
  input: {
    title: string;
    caption: string;
    hashtags?: string;
    audioTrack?: string;
    category: ReelCategory;
    accentPalette: AccentPalette;
    mediaUrl?: string;
    visibility: ReelVisibility;
  },
): Promise<string> {
  const id = makeId('reel');
  const path = `reels/${id}`;
  const trimmedUrl = input.mediaUrl?.trim();
  const handle = deriveHandle(profile.displayName, profile.email);

  try {
    await setDoc(doc(db, 'reels', id), {
      id,
      authorUid: profile.uid,
      authorName: profile.displayName.slice(0, 120) || 'Elijah Member',
      authorHandle: handle.slice(0, 64),
      ...(profile.photoURL ? { authorPhoto: profile.photoURL.slice(0, 512) } : {}),
      title: input.title.trim().slice(0, 140),
      caption: input.caption.trim().slice(0, 500),
      hashtags: (input.hashtags || '#elijah').trim().slice(0, 160),
      audioTrack: (input.audioTrack || 'Original Audio').trim().slice(0, 100),
      category: input.category,
      accentPalette: input.accentPalette,
      ...(trimmedUrl ? { mediaUrl: trimmedUrl.slice(0, 512) } : {}),
      visibility: input.visibility,
      likesCount: 0,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteReel(reelId: string): Promise<void> {
  const path = `reels/${reelId}`;
  try {
    await deleteDoc(doc(db, 'reels', reelId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleReelLike(
  reelId: string,
  uid: string,
  currentlyLiked: boolean,
  currentLikesCount: number,
): Promise<void> {
  const path = `reels/${reelId}`;
  const reelRef = doc(db, 'reels', reelId);
  const likeRef = doc(db, 'reels', reelId, 'likes', uid);

  try {
    const batch = writeBatch(db);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(reelRef, {
        likesCount: Math.max(0, currentLikesCount - 1),
      });
    } else {
      batch.set(likeRef, {
        uid,
        reelId,
        createdAt: serverTimestamp(),
      });
      batch.update(reelRef, {
        likesCount: currentLikesCount + 1,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleReelBookmark(
  reelId: string,
  uid: string,
  currentlyBookmarked: boolean,
  currentBookmarksCount: number,
): Promise<void> {
  const path = `reels/${reelId}`;
  const reelRef = doc(db, 'reels', reelId);
  const bookmarkRef = doc(db, 'reels', reelId, 'bookmarks', uid);

  try {
    const batch = writeBatch(db);
    if (currentlyBookmarked) {
      batch.delete(bookmarkRef);
      batch.update(reelRef, {
        bookmarksCount: Math.max(0, currentBookmarksCount - 1),
      });
    } else {
      batch.set(bookmarkRef, {
        uid,
        reelId,
        createdAt: serverTimestamp(),
      });
      batch.update(reelRef, {
        bookmarksCount: currentBookmarksCount + 1,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleFollowAuthor(
  followerUid: string,
  targetUid: string,
  currentlyFollowing: boolean,
): Promise<void> {
  if (followerUid === targetUid) return;
  const followId = `${followerUid}_${targetUid}`;
  const path = `follows/${followId}`;
  try {
    if (currentlyFollowing) {
      await deleteDoc(doc(db, 'follows', followId));
    } else {
      await setDoc(doc(db, 'follows', followId), {
        id: followId,
        followerUid,
        targetUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addReelComment(
  reelId: string,
  profile: UserProfile,
  text: string,
  currentCommentsCount: number,
): Promise<void> {
  const commentId = makeId('cmt');
  const path = `reels/${reelId}/comments/${commentId}`;
  const reelRef = doc(db, 'reels', reelId);
  const commentRef = doc(db, 'reels', reelId, 'comments', commentId);

  try {
    const batch = writeBatch(db);
    batch.set(commentRef, {
      id: commentId,
      reelId,
      authorUid: profile.uid,
      authorName: profile.displayName.slice(0, 120) || 'Elijah Member',
      ...(profile.photoURL ? { authorPhoto: profile.photoURL.slice(0, 512) } : {}),
      text: text.trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
    batch.update(reelRef, {
      commentsCount: currentCommentsCount + 1,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function incrementReelShare(
  reelId: string,
  currentSharesCount: number,
): Promise<void> {
  const path = `reels/${reelId}`;
  try {
    await updateDoc(doc(db, 'reels', reelId), {
      sharesCount: currentSharesCount + 1,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupDirectoryEntry(elijahId: string): Promise<DirectoryEntry | null> {
  const normalized = elijahId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (normalized.length < 4) return null;
  const path = `directory/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'directory', normalized));
    if (!snap.exists()) return null;
    return snap.data() as DirectoryEntry;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function depositWalletFunds(uid: string, amount: number): Promise<void> {
  const cleanAmount = Math.round(amount * 100) / 100;
  if (cleanAmount <= 0) return;
  const path = `wallets/${uid}`;
  const walletRef = doc(db, 'wallets', uid);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(walletRef);
      if (!snap.exists()) {
        throw new Error('Wallet account not found.');
      }
      const currentBalance = Number(snap.data().balance || 0);
      const nextBalance = Math.min(10000000, Math.round((currentBalance + cleanAmount) * 100) / 100);
      tx.update(walletRef, {
        balance: nextBalance,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendP2PTransfer(
  sender: UserProfile,
  recipientElijahId: string,
  rawAmount: number,
  note: string,
): Promise<void> {
  const cleanId = recipientElijahId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const amount = Math.round(rawAmount * 100) / 100;
  if (!cleanId || amount <= 0) {
    throw new Error('Enter a valid recipient ID and amount.');
  }

  const recipient = await lookupDirectoryEntry(cleanId);
  if (!recipient) {
    throw new Error(`No Elijah account found for ID "${cleanId}".`);
  }
  if (recipient.uid === sender.uid) {
    throw new Error('You cannot transfer funds to your own Elijah ID.');
  }

  const transferId = makeId('tx');
  const senderWalletRef = doc(db, 'wallets', sender.uid);
  const recipientWalletRef = doc(db, 'wallets', recipient.uid);
  const transferRef = doc(db, 'transfers', transferId);
  const path = `transfers/${transferId}`;

  try {
    await runTransaction(db, async (tx) => {
      const senderSnap = await tx.get(senderWalletRef);
      const recipientSnap = await tx.get(recipientWalletRef);

      if (!senderSnap.exists()) {
        throw new Error('Your Cloud Banking wallet is still initializing.');
      }
      if (!recipientSnap.exists()) {
        throw new Error('Recipient wallet has not been activated yet.');
      }

      const senderBal = Number(senderSnap.data().balance || 0);
      const recipientBal = Number(recipientSnap.data().balance || 0);

      if (senderBal < amount) {
        throw new Error('Insufficient balance for this transfer.');
      }

      const nextSenderBal = Math.round((senderBal - amount) * 100) / 100;
      const nextRecipientBal = Math.round((recipientBal + amount) * 100) / 100;

      tx.set(transferRef, {
        id: transferId,
        senderUid: sender.uid,
        senderElijahId: sender.elijahId,
        recipientUid: recipient.uid,
        recipientElijahId: recipient.elijahId,
        recipientName: recipient.displayName.slice(0, 120),
        participants: [sender.uid, recipient.uid],
        amount,
        note: note.trim().slice(0, 160),
        createdAt: serverTimestamp(),
      });

      tx.update(senderWalletRef, {
        balance: nextSenderBal,
        lastTransferId: transferId,
        updatedAt: serverTimestamp(),
      });

      tx.update(recipientWalletRef, {
        balance: nextRecipientBal,
        lastTransferId: transferId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveLabWorkspace(
  uid: string,
  input: {
    type: LabWorkspaceType;
    title: string;
    summary: string;
    details: Record<string, string | number | boolean>;
  },
): Promise<string> {
  const id = makeId('lab');
  const path = `labWorkspaces/${id}`;
  try {
    await setDoc(doc(db, 'labWorkspaces', id), {
      id,
      ownerUid: uid,
      type: input.type,
      title: input.title.trim().slice(0, 120),
      summary: input.summary.trim().slice(0, 300),
      details: input.details,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteLabWorkspace(workspaceId: string): Promise<void> {
  const path = `labWorkspaces/${workspaceId}`;
  try {
    await deleteDoc(doc(db, 'labWorkspaces', workspaceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export const STARTER_REEL_BACKDROPS = [
  {
    id: 'blossom',
    label: 'Golden Blossom',
    url: '/src/assets/images/reel_crimson_blossom_1796978640953.jpg',
  },
  {
    id: 'synthwave',
    label: 'Midnight Street',
    url: '/src/assets/images/reel_midnight_synthwave_1796978642129.jpg',
  },
  {
    id: 'crystal',
    label: 'Bismuth Prism',
    url: '/src/assets/images/reel_chemistry_prism_1796978643220.jpg',
  },
];

export async function seedStarterReels(profile: UserProfile): Promise<void> {
  const handle = deriveHandle(profile.displayName, profile.email);
  const starters: Array<{
    title: string;
    caption: string;
    hashtags: string;
    audioTrack: string;
    category: ReelCategory;
    accentPalette: AccentPalette;
    mediaUrl: string;
  }> = [
    {
      title: 'Golden hour macro blossoms',
      caption: 'Golden hour macro blossoms moving in slow breeze.',
      hashtags: '#cinematography  #elijah  #nightshift',
      audioTrack: 'Midnight Synthwave',
      category: 'Lifestyle',
      accentPalette: 'cyan-rose',
      mediaUrl: '/src/assets/images/reel_crimson_blossom_1796978640953.jpg',
    },
    {
      title: 'Rain reflections after midnight',
      caption: 'Neon glow and rain-slicked asphalt after late studio session.',
      hashtags: '#creative  #streetfilm  #elijah',
      audioTrack: 'Neon Rain Loop',
      category: 'Creative',
      accentPalette: 'indigo-sky',
      mediaUrl: '/src/assets/images/reel_midnight_synthwave_1796978642129.jpg',
    },
    {
      title: 'Iridescent bismuth crystal facets',
      caption: 'Bismuth and quartz lattice symmetry under dual-spectrum lab lighting.',
      hashtags: '#chemistry  #techlab  #elijah',
      audioTrack: 'Orbital Pulse',
      category: 'Chemistry',
      accentPalette: 'amber-violet',
      mediaUrl: '/src/assets/images/reel_chemistry_prism_1796978643220.jpg',
    },
  ];

  const batch = writeBatch(db);
  try {
    for (const item of starters) {
      const id = makeId('reel');
      batch.set(doc(db, 'reels', id), {
        id,
        authorUid: profile.uid,
        authorName: profile.displayName.slice(0, 120) || 'Elijah Member',
        authorHandle: handle.slice(0, 64),
        ...(profile.photoURL ? { authorPhoto: profile.photoURL.slice(0, 512) } : {}),
        title: item.title,
        caption: item.caption,
        hashtags: item.hashtags,
        audioTrack: item.audioTrack,
        category: item.category,
        accentPalette: item.accentPalette,
        mediaUrl: item.mediaUrl,
        visibility: 'public',
        likesCount: 0,
        commentsCount: 0,
        bookmarksCount: 0,
        sharesCount: 0,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reels');
  }
}

export function formatTimestamp(ts?: { seconds: number } | null): string {
  if (!ts || typeof ts.seconds !== 'number') return 'Just now';
  const date = new Date(ts.seconds * 1000);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const PALETTE_STYLES: Record<AccentPalette, string> = {
  'cyan-rose': 'from-[#2A8A98] via-[#8F3566] to-[#D62649]',
  'emerald-teal': 'from-[#16655C] via-[#1B4E68] to-[#13293D]',
  'amber-violet': 'from-[#B45309] via-[#7E22CE] to-[#311042]',
  'indigo-sky': 'from-[#1D4ED8] via-[#4338CA] to-[#0F172A]',
};
