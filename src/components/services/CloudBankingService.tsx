import { useEffect, useState } from 'react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  PlusCircle,
  Search,
  Send,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  depositWalletFunds,
  formatTimestamp,
  lookupDirectoryEntry,
  sendP2PTransfer,
} from '../../services/elijahData';
import type {
  DirectoryEntry,
  TransferRecord,
  UserProfile,
  WalletAccount,
} from '../../types';

interface CloudBankingServiceProps {
  profile: UserProfile;
}

export function CloudBankingService({ profile }: CloudBankingServiceProps) {
  const [wallet, setWallet] = useState<WalletAccount | null>(null);
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);
  const [copiedId, setCopiedId] = useState(false);

  const [recipientIdInput, setRecipientIdInput] = useState('');
  const [verifiedRecipient, setVerifiedRecipient] = useState<DirectoryEntry | null>(null);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [sending, setSending] = useState(false);
  const [transferFeedback, setTransferFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [depositing, setDepositing] = useState(false);

  // Live wallet listener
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

  // Live transfers listener
  useEffect(() => {
    const path = 'transfers';
    const q = query(
      collection(db, path),
      where('participants', 'array-contains', profile.uid),
      limit(50),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as TransferRecord);
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setTransfers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [profile.uid]);

  const handleCopyElijahId = async () => {
    try {
      await navigator.clipboard.writeText(profile.elijahId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDeposit = async (amount: number) => {
    if (depositing) return;
    setDepositing(true);
    try {
      await depositWalletFunds(profile.uid, amount);
    } finally {
      setDepositing(false);
    }
  };

  const handleLookup = async () => {
    const clean = recipientIdInput.trim().toUpperCase();
    if (!clean) return;
    setLookingUp(true);
    setLookupMessage(null);
    setVerifiedRecipient(null);
    try {
      const found = await lookupDirectoryEntry(clean);
      if (!found) {
        setLookupMessage(`No account found for ${clean}`);
      } else if (found.uid === profile.uid) {
        setLookupMessage('That is your own Elijah ID.');
      } else {
        setVerifiedRecipient(found);
      }
    } catch {
      setLookupMessage('Lookup failed. Check the ID format.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleSendTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountInput);
    if (!recipientIdInput.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setTransferFeedback({
        type: 'error',
        text: 'Enter a valid Elijah ID and positive amount.',
      });
      return;
    }
    setSending(true);
    setTransferFeedback(null);
    try {
      await sendP2PTransfer(profile, recipientIdInput, numericAmount, noteInput);
      setTransferFeedback({
        type: 'success',
        text: `Sent $${numericAmount.toFixed(2)} to ${recipientIdInput.trim().toUpperCase()}.`,
      });
      setAmountInput('');
      setNoteInput('');
      setVerifiedRecipient(null);
    } catch (err) {
      setTransferFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Transfer could not be completed.',
      });
    } finally {
      setSending(false);
    }
  };

  const balanceDisplay = (wallet?.balance ?? 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Wallet & Quick Actions */}
      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-2xl bg-[#101420] border border-white/10 p-6 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-400">Available Cloud Balance</p>
              <p className="text-3xl sm:text-4xl font-semibold text-white tracking-tight tabular-nums">
                ${balanceDisplay}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400">USD</span>
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400">Your Elijah P2P ID</p>
              <p className="text-sm font-mono font-semibold text-white tracking-wide">
                {profile.elijahId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyElijahId}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              {copiedId ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">Quick Deposit</p>
            <div className="grid grid-cols-3 gap-2">
              {[100, 250, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={depositing}
                  onClick={() => void handleDeposit(amt)}
                  className="min-h-[44px] rounded-xl bg-[#080A11] border border-white/10 hover:border-white/25 text-xs font-semibold text-white tabular-nums flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <PlusCircle className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>+${amt}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Transfer History */}
        <div className="rounded-2xl bg-[#101420] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Recent P2P Transfers</h3>
            <span className="text-xs text-slate-400 tabular-nums">{transfers.length}</span>
          </div>

          {transfers.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              No transfers yet. Send funds using any recipient&apos;s Elijah P2P ID.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {transfers.slice(0, 8).map((tx) => {
                const isSender = tx.senderUid === profile.uid;
                return (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSender
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {isSender ? (
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {isSender ? `To ${tx.recipientName}` : `From ${tx.senderElijahId}`}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {isSender ? tx.recipientElijahId : tx.senderElijahId}
                          {tx.note ? ` · ${tx.note}` : ''} · {formatTimestamp(tx.createdAt)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-semibold tabular-nums whitespace-nowrap ${
                        isSender ? 'text-slate-200' : 'text-emerald-400'
                      }`}
                    >
                      {isSender ? '-' : '+'}${tx.amount.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: P2P Transfer Form */}
      <form
        onSubmit={handleSendTransfer}
        className="lg:col-span-7 rounded-2xl bg-[#101420] border border-white/10 p-6 space-y-5"
      >
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-white">Send P2P Transfer by Elijah ID</h3>
          <p className="text-xs text-slate-400">
            Instant atomic settlement between Elijah wallets.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="recipient-id" className="text-xs font-medium text-slate-300">
            Recipient Elijah ID
          </label>
          <div className="flex gap-2">
            <input
              id="recipient-id"
              type="text"
              value={recipientIdInput}
              onChange={(e) => {
                setRecipientIdInput(e.target.value.toUpperCase());
                setVerifiedRecipient(null);
                setLookupMessage(null);
              }}
              placeholder="ELJ-XXXXXX"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30"
            />
            <button
              type="button"
              onClick={handleLookup}
              disabled={lookingUp || !recipientIdInput.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lookingUp ? 'Checking...' : 'Verify ID'}</span>
            </button>
          </div>
          {verifiedRecipient && (
            <p className="text-xs text-emerald-400">
              Verified account: {verifiedRecipient.displayName} ({verifiedRecipient.elijahId})
            </p>
          )}
          {lookupMessage && <p className="text-xs text-slate-400">{lookupMessage}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="transfer-amount" className="text-xs font-medium text-slate-300">
              Amount (USD)
            </label>
            <input
              id="transfer-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="25.00"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white tabular-nums placeholder:text-slate-500 focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="transfer-note" className="text-xs font-medium text-slate-300">
              Reference Note
            </label>
            <input
              id="transfer-note"
              type="text"
              maxLength={160}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Studio split, dinner, etc."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30"
            />
          </div>
        </div>

        {transferFeedback && (
          <p
            role="status"
            className={`text-xs ${
              transferFeedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {transferFeedback.text}
          </p>
        )}

        <button
          type="submit"
          disabled={sending}
          className="w-full min-h-[48px] px-6 rounded-xl bg-white text-[#080A11] hover:bg-slate-200 active:scale-[0.99] disabled:opacity-60 text-sm font-semibold transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{sending ? 'Settling Transfer...' : 'Send P2P Transfer'}</span>
        </button>
      </form>
    </div>
  );
}
