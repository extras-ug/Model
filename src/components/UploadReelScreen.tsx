import { useState } from 'react';
import { Check, Music, Upload } from 'lucide-react';
import {
  createReel,
  deriveHandle,
  PALETTE_STYLES,
  STARTER_REEL_BACKDROPS,
} from '../services/elijahData';
import type {
  AccentPalette,
  ReelCategory,
  ReelVisibility,
  UserProfile,
} from '../types';

interface UploadReelScreenProps {
  profile: UserProfile;
  initialPreset?: {
    title?: string;
    caption?: string;
    category?: ReelCategory;
    accentPalette?: AccentPalette;
  };
  onPublished: () => void;
}

const CATEGORIES: ReelCategory[] = ['Creative', 'Banking', 'Chemistry', 'Tech Lab', 'Lifestyle'];

const PALETTES: Array<{ id: AccentPalette; label: string }> = [
  { id: 'cyan-rose', label: 'Elijah Gradient' },
  { id: 'emerald-teal', label: 'Banking Emerald' },
  { id: 'amber-violet', label: 'Lab Amber' },
  { id: 'indigo-sky', label: 'Deep Indigo' },
];

export function UploadReelScreen({
  profile,
  initialPreset,
  onPublished,
}: UploadReelScreenProps) {
  const [title, setTitle] = useState(initialPreset?.title || '');
  const [caption, setCaption] = useState(initialPreset?.caption || '');
  const [hashtags, setHashtags] = useState('#cinematography  #elijah');
  const [audioTrack, setAudioTrack] = useState('Midnight Synthwave');
  const [category, setCategory] = useState<ReelCategory>(initialPreset?.category || 'Creative');
  const [accentPalette, setAccentPalette] = useState<AccentPalette>(
    initialPreset?.accentPalette || 'cyan-rose',
  );
  const [mediaUrl, setMediaUrl] = useState(STARTER_REEL_BACKDROPS[0].url);
  const [visibility, setVisibility] = useState<ReelVisibility>('public');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedSuccess, setPublishedSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a reel title.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await createReel(profile, {
        title,
        caption: caption.trim() || title.trim(),
        hashtags,
        audioTrack,
        category,
        accentPalette,
        mediaUrl: mediaUrl.trim() || undefined,
        visibility,
      });
      setPublishedSuccess(true);
      setTitle('');
      setCaption('');
      setTimeout(() => {
        setPublishedSuccess(false);
        onPublished();
      }, 600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish reel.');
    } finally {
      setSubmitting(false);
    }
  };

  const handle = deriveHandle(profile.displayName, profile.email);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
          + Upload Reel
        </h1>
        <p className="text-sm text-slate-400">
          Compose a vertical reel with hashtags and audio track for the Elijah Home feed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-[#101420] border border-white/10 p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="reel-title" className="text-xs font-medium text-slate-300">
                Title
              </label>
              <span className="text-xs text-slate-500 tabular-nums">{title.length}/140</span>
            </div>
            <input
              id="reel-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              required
              placeholder="Golden hour macro blossoms"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="reel-caption" className="text-xs font-medium text-slate-300">
                Caption
              </label>
              <span className="text-xs text-slate-500 tabular-nums">{caption.length}/500</span>
            </div>
            <textarea
              id="reel-caption"
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={500}
              placeholder="Golden hour macro blossoms moving in slow breeze."
              className="w-full p-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="reel-hashtags" className="text-xs font-medium text-slate-300">
                Hashtags
              </label>
              <input
                id="reel-hashtags"
                type="text"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                maxLength={160}
                placeholder="#cinematography #elijah"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-sky-400 placeholder:text-slate-500 focus:outline-none focus:border-white/30"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="reel-audio" className="text-xs font-medium text-slate-300">
                Audio Track
              </label>
              <input
                id="reel-audio"
                type="text"
                value={audioTrack}
                onChange={(e) => setAudioTrack(e.target.value)}
                maxLength={100}
                placeholder="Midnight Synthwave"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="reel-category" className="text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                id="reel-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReelCategory)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white focus:outline-none focus:border-white/30"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="reel-visibility" className="text-xs font-medium text-slate-300">
                Visibility
              </label>
              <select
                id="reel-visibility"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as ReelVisibility)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white focus:outline-none focus:border-white/30"
              >
                <option value="public">Public (For You Feed)</option>
                <option value="private">Private (Profile Only)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">Backdrop Visual</span>
            <div className="grid grid-cols-3 gap-2">
              {STARTER_REEL_BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setMediaUrl(b.url)}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    mediaUrl === b.url
                      ? 'border-white bg-white/10 text-white'
                      : 'border-white/10 bg-[#080A11] text-slate-400 hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="reel-media-url" className="text-xs font-medium text-slate-300">
              Custom Image or Video URL (.mp4 / .jpg)
            </label>
            <input
              id="reel-media-url"
              type="text"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              maxLength={512}
              placeholder="https://..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#080A11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">Fallback Gradient</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setAccentPalette(p.id)}
                  className={`min-h-[40px] p-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                    accentPalette === p.id
                      ? 'border-white bg-white/10 text-white'
                      : 'border-white/10 bg-[#080A11] text-slate-400 hover:text-white'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full bg-gradient-to-br ${PALETTE_STYLES[p.id]} shrink-0`}
                  />
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-6 rounded-xl bg-gradient-to-r from-[#3BB3C3] via-[#A93C73] to-[#EA284C] text-white hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-sm font-semibold transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
          >
            {publishedSuccess ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Published</span>
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Publishing...' : 'Publish Reel'}</span>
              </>
            )}
          </button>
        </form>

        {/* Live 9:16 Vertical Preview */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-3">
          <p className="text-xs font-medium text-slate-400 self-start">9:16 Feed Preview</p>
          <div
            className={`relative w-full max-w-[320px] aspect-[9/16] rounded-3xl overflow-hidden border border-white/15 bg-gradient-to-br ${PALETTE_STYLES[accentPalette]} shadow-2xl`}
          >
            {mediaUrl.trim() ? (
              <img
                src={mediaUrl.trim()}
                alt="Reel preview"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/30"
            />
            <div className="absolute left-4 right-12 bottom-5 z-10 space-y-1.5">
              <p className="text-sm font-bold text-white">{handle}</p>
              <p className="text-xs text-white/95 line-clamp-2">
                {caption.trim() || title.trim() || 'Golden hour macro blossoms moving in slow breeze.'}
              </p>
              <p className="text-xs font-medium text-sky-400 truncate">
                {hashtags || '#cinematography #elijah'}
              </p>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/50 backdrop-blur-md text-[11px] text-white">
                <Music className="h-3 w-3 text-sky-400" aria-hidden="true" />
                <span className="truncate">{audioTrack || 'Midnight Synthwave'}</span>
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-white/20">
              <div className="h-full w-1/3 bg-rose-500" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
