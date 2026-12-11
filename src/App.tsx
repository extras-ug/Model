import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  FlaskConical,
  Home,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { ensureUserAccountSetup } from './services/elijahData';
import { LogoMark } from './components/LogoMark';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeFeed } from './components/HomeFeed';
import { ElijahLabHub } from './components/ElijahLabHub';
import { ServicesHub } from './components/ServicesHub';
import { UploadReelScreen } from './components/UploadReelScreen';
import { ProfileHome } from './components/ProfileHome';
import type { AccentPalette, AppTab, ServiceTab, UserProfile } from './types';

function ElijahApp() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeService, setActiveService] = useState<ServiceTab>('banking');
  const [uploadPreset, setUploadPreset] = useState<
    | {
        title: string;
        caption: string;
        category: 'Creative';
        accentPalette: AccentPalette;
      }
    | undefined
  >(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }
      try {
        const userProfile = await ensureUserAccountSetup(nextUser);
        setProfile(userProfile);
      } catch (err) {
        console.error(err);
        setAuthError('Unable to finish loading your account. Please try again.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    if (isSigningIn) return;
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    setAuthError(null);
    await signOut(auth);
    setActiveTab('home');
  };

  const handleOpenService = (service: ServiceTab) => {
    setActiveService(service);
    setActiveTab('services');
  };

  const handleOpenUpload = () => {
    setUploadPreset(undefined);
    setActiveTab('upload');
  };

  const handleSendFromStudioToUpload = (preset: {
    title: string;
    caption: string;
    category: 'Creative';
    accentPalette: AccentPalette;
  }) => {
    setUploadPreset(preset);
    setActiveTab('upload');
  };

  if (!authReady) {
    return (
      <main className="min-h-dvh w-full flex items-center justify-center bg-[#080A11]">
        <LogoMark size="lg" />
      </main>
    );
  }

  // Unauthenticated view: ONLY Logo and Login Button
  if (!profile) {
    return (
      <main className="relative min-h-dvh w-full flex flex-col items-center justify-center bg-[#080A11] px-6 py-12 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 38%, rgba(30, 41, 66, 0.28), transparent 64%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center gap-12">
          <LogoMark size="lg" />

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={handleLogin}
              disabled={isSigningIn}
              className="min-h-[48px] min-w-[180px] px-9 rounded-full bg-white text-[#080A11] hover:bg-slate-100 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed text-sm font-semibold tracking-tight shadow-[0_10px_32px_rgba(255,255,255,0.12)] transition-all duration-150 flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080A11]"
            >
              {isSigningIn ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogIn className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSigningIn ? 'Signing in...' : 'Log in'}</span>
            </button>

            {authError && (
              <p role="alert" className="text-xs text-rose-400 text-center max-w-xs">
                {authError}
              </p>
            )}
          </div>
        </div>
      </main>
    );
  }

  // Authenticated 5-Tab Elijah App matching screenshot: Home | Elijah | + | Services | Profile
  const navItems: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'elijah', label: 'Elijah', icon: FlaskConical },
    { id: 'upload', label: 'Upload', icon: Plus },
    { id: 'services', label: 'Services', icon: Wallet },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="min-h-dvh bg-[#080A11] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-white/10 bg-[#0B0E18] p-5 justify-between z-30">
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-2">
            <LogoMark size="sm" />
            <span className="text-lg font-semibold tracking-tight text-white">Elijah</span>
          </div>

          <nav aria-label="Primary navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const isUpload = item.id === 'upload';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => (isUpload ? handleOpenUpload() : setActiveTab(item.id))}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                    isUpload
                      ? 'bg-gradient-to-r from-[#3BB3C3] via-[#A93C73] to-[#EA284C] text-white font-semibold shadow-md'
                      : active
                        ? 'bg-white text-[#080A11] font-semibold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isUpload ? '+ Upload' : item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="px-2 space-y-0.5">
            <p className="text-xs font-semibold text-white truncate">{profile.displayName}</p>
            <p className="text-[11px] font-mono text-slate-400 truncate">{profile.elijahId}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[44px] px-3.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <main className={`flex-1 lg:pl-64 ${activeTab === 'home' ? 'pb-16 lg:pb-0' : 'pb-24 lg:pb-12'}`}>
        {activeTab === 'home' && (
          <HomeFeed profile={profile} onOpenUpload={handleOpenUpload} />
        )}

        {activeTab === 'elijah' && <ElijahLabHub profile={profile} />}

        {activeTab === 'upload' && (
          <UploadReelScreen
            profile={profile}
            initialPreset={uploadPreset}
            onPublished={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'services' && (
          <ServicesHub
            profile={profile}
            activeService={activeService}
            onChangeService={setActiveService}
            onSendToUpload={handleSendFromStudioToUpload}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileHome
            profile={profile}
            onProfileUpdated={setProfile}
            onOpenService={handleOpenService}
            onOpenElijahLab={() => setActiveTab('elijah')}
            onOpenUpload={handleOpenUpload}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Mobile Bottom 5-Tab Navigation Bar matching screenshot */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#06070B]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center px-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const isUpload = item.id === 'upload';

          if (isUpload) {
            return (
              <div key={item.id} className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleOpenUpload}
                  aria-label="Upload Reel"
                  className="h-10 w-12 rounded-xl bg-gradient-to-br from-[#3BB3C3] via-[#A93C73] to-[#EA284C] text-white shadow-[0_4px_18px_rgba(234,40,76,0.35)] active:scale-95 flex items-center justify-center cursor-pointer transition-transform"
                >
                  <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                </button>
              </div>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full flex items-center justify-center transition-colors ${
                  active ? 'bg-rose-500/20 text-white' : ''
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ElijahApp />
    </ErrorBoundary>
  );
}
