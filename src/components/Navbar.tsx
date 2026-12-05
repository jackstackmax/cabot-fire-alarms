import { ArrowUpRight } from 'lucide-react';
import { CABOT_LOGO_URL } from '../lib/assets';

interface NavbarProps {
  activeView: 'marketing' | 'portal';
  isAuthenticated: boolean;
  onNavigateView: (view: 'marketing' | 'portal') => void;
  onJumpToSection: (sectionId: string) => void;
}

export function Navbar({
  activeView,
  isAuthenticated,
  onNavigateView,
  onJumpToSection,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-zinc-200">
      <div className="max-w-[1280px] mx-auto px-6 h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Prominent Tightly-Extracted CabotFire Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigateView('marketing')}
          aria-label="CabotFire Fire Alarms Home"
          className="flex items-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E61E32] rounded"
        >
          <img
            src={CABOT_LOGO_URL}
            alt="CabotFire"
            className="h-10 sm:h-12 w-auto object-contain"
          />
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-700">
          <button
            type="button"
            onClick={() => onJumpToSection('services')}
            className="hover:text-[#E61E32] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('standards')}
            className="hover:text-[#E61E32] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            BS 5839
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('book-survey')}
            className="hover:text-[#E61E32] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Free Survey
          </button>
          <a
            href="https://cabotfire.co.uk"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#E61E32] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            <span>CabotFire.co.uk</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {activeView === 'marketing' ? (
            <button
              type="button"
              onClick={() => onNavigateView('portal')}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E61E32]"
            >
              {isAuthenticated ? 'Open Portal' : 'Customer Portal'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateView('marketing')}
              className="px-4 py-2.5 text-sm font-semibold text-zinc-900 bg-zinc-100 border border-zinc-200 rounded-lg hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            >
              Back to Website
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
