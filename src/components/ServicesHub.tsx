import { useState } from 'react';
import {
  Compass,
  FileSpreadsheet,
  Landmark,
  Megaphone,
  PiggyBank,
} from 'lucide-react';
import { CloudBankingService } from './services/CloudBankingService';
import { CreativeStudioService } from './services/CreativeStudioService';
import { depositWalletFunds } from '../services/elijahData';
import type { AccentPalette, ServiceTab, UserProfile } from '../types';

interface ServicesHubProps {
  profile: UserProfile;
  activeService: ServiceTab;
  onChangeService: (service: ServiceTab) => void;
  onSendToUpload: (preset: {
    title: string;
    caption: string;
    category: 'Creative';
    accentPalette: AccentPalette;
  }) => void;
}

export function ServicesHub({
  profile,
  activeService,
  onChangeService,
  onSendToUpload,
}: ServicesHubProps) {
  // Save vault state
  const [saveGoalAmount, setSaveGoalAmount] = useState(500);
  const [vaultBoostBusy, setVaultBoostBusy] = useState(false);
  const [vaultMessage, setVaultMessage] = useState<string | null>(null);

  // Loans calculator state
  const [loanPrincipal, setLoanPrincipal] = useState(1500);
  const [loanMonths, setLoanMonths] = useState(6);

  // Ads estimator state
  const [adBudget, setAdBudget] = useState(50);

  const tabs: Array<{ id: ServiceTab; label: string; icon: typeof Landmark }> = [
    { id: 'banking', label: 'Bank', icon: Landmark },
    { id: 'save', label: 'Save', icon: PiggyBank },
    { id: 'loans', label: 'Loans', icon: FileSpreadsheet },
    { id: 'ads', label: 'Ads', icon: Megaphone },
    { id: 'studio', label: 'Studio', icon: Compass },
  ];

  const monthlyLoanPayment = (
    (loanPrincipal * (1 + 0.045 * (loanMonths / 12))) /
    loanMonths
  ).toFixed(2);

  const estimatedImpressions = Math.round(adBudget * 240).toLocaleString();

  const handleDepositGoal = async () => {
    if (vaultBoostBusy) return;
    setVaultBoostBusy(true);
    setVaultMessage(null);
    try {
      await depositWalletFunds(profile.uid, saveGoalAmount);
      setVaultMessage(`Added $${saveGoalAmount.toFixed(2)} to your Elijah Bank Wallet.`);
    } finally {
      setVaultBoostBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Elijah Services
          </h1>
          <p className="text-sm text-slate-400">
            Cloud Banking & P2P ID Transfers, Savings, Credit, Reel Ads, and Creative Studio.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Services"
          className="flex items-center gap-1 p-1 rounded-xl bg-[#101420] border border-white/10 overflow-x-auto"
        >
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeService === t.id}
                onClick={() => onChangeService(t.id)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeService === t.id
                    ? 'bg-white text-[#080A11]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeService === 'banking' && <CloudBankingService profile={profile} />}

      {activeService === 'save' && (
        <div className="rounded-2xl bg-[#101420] border border-white/10 p-6 max-w-xl space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Elijah Smart Savings Deposit</h2>
            <p className="text-xs text-slate-400">
              Top up your Cloud Balance immediately with projected 4.8% APY yield.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Deposit Amount</span>
              <span className="font-semibold text-emerald-400 tabular-nums">
                ${saveGoalAmount.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={2000}
              step={50}
              value={saveGoalAmount}
              onChange={(e) => setSaveGoalAmount(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
          <div className="p-4 rounded-xl bg-[#080A11] border border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-400">Estimated Annual Yield (4.8% APY)</span>
            <span className="font-semibold text-white tabular-nums">
              +${(saveGoalAmount * 0.048).toFixed(2)} / yr
            </span>
          </div>
          {vaultMessage && <p className="text-xs text-emerald-400">{vaultMessage}</p>}
          <button
            type="button"
            disabled={vaultBoostBusy}
            onClick={() => void handleDepositGoal()}
            className="w-full min-h-[46px] rounded-xl bg-white text-[#080A11] hover:bg-slate-200 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {vaultBoostBusy ? 'Depositing...' : `Deposit $${saveGoalAmount} to Wallet`}
          </button>
        </div>
      )}

      {activeService === 'loans' && (
        <div className="rounded-2xl bg-[#101420] border border-white/10 p-6 max-w-xl space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Creator & Lab Micro-Credit</h2>
            <p className="text-xs text-slate-400">
              Estimate flexible repayment terms at 4.5% APR for equipment or studio upgrades.
            </p>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Principal Amount</span>
                <span className="font-semibold text-white tabular-nums">${loanPrincipal}</span>
              </div>
              <input
                type="range"
                min={250}
                max={5000}
                step={250}
                value={loanPrincipal}
                onChange={(e) => setLoanPrincipal(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Term Length</span>
                <span className="font-semibold text-white tabular-nums">{loanMonths} months</span>
              </div>
              <input
                type="range"
                min={3}
                max={24}
                step={3}
                value={loanMonths}
                onChange={(e) => setLoanMonths(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#080A11] border border-white/10 flex items-center justify-between">
            <span className="text-xs text-slate-400">Estimated Monthly Payment</span>
            <span className="text-xl font-semibold text-amber-400 tabular-nums">
              ${monthlyLoanPayment}/mo
            </span>
          </div>
        </div>
      )}

      {activeService === 'ads' && (
        <div className="rounded-2xl bg-[#101420] border border-white/10 p-6 max-w-xl space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Elijah Reel Boost Estimator</h2>
            <p className="text-xs text-slate-400">
              Forecast reach across the For You stream before launching a creator promotion.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Campaign Budget</span>
              <span className="font-semibold text-white tabular-nums">${adBudget}</span>
            </div>
            <input
              type="range"
              min={10}
              max={500}
              step={10}
              value={adBudget}
              onChange={(e) => setAdBudget(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#080A11] border border-white/10">
              <p className="text-xs text-slate-400">Est. Reel Impressions</p>
              <p className="text-xl font-semibold text-white tabular-nums mt-1">
                {estimatedImpressions}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#080A11] border border-white/10">
              <p className="text-xs text-slate-400">Target Audience</p>
              <p className="text-sm font-semibold text-rose-400 mt-1">For You Stream</p>
            </div>
          </div>
        </div>
      )}

      {activeService === 'studio' && (
        <CreativeStudioService profile={profile} onSendToUpload={onSendToUpload} />
      )}
    </div>
  );
}
