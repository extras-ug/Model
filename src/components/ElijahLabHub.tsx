import { FlaskConical } from 'lucide-react';
import { ChemistryTechLabService } from './services/ChemistryTechLabService';
import type { UserProfile } from '../types';

interface ElijahLabHubProps {
  profile: UserProfile;
}

export function ElijahLabHub({ profile }: ElijahLabHubProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-full bg-gradient-to-br from-[#38BDF8] via-[#6366F1] to-[#A855F7] flex items-center justify-center shrink-0">
          <FlaskConical className="h-5 w-5 text-white" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white truncate">
            Elijah Chemistry & Tech Lab
          </h1>
          <p className="text-xs text-sky-400">
            Interactive Molecular Scaffolds & Digital Circuit Bench
          </p>
        </div>
      </div>

      <ChemistryTechLabService profile={profile} />
    </div>
  );
}
