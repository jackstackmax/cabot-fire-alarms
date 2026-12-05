import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Mail,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ResilientImage } from './ResilientImage';
import { isValidEmail, isValidPostcode } from '../lib/validation';
import { submitServiceInquiry } from '../lib/portalService';
import { CABOT_LOGO_WHITE_URL, withBase } from '../lib/assets';

interface MarketingSiteProps {
  user: User | null;
  onOpenPortal: () => void;
  onRequestGoogleSignIn: () => Promise<User | null>;
}

const SYSTEM_OPTIONS = [
  'Addressable Fire Alarm (BS 5839-1)',
  'Conventional Fire Alarm (BS 5839-1)',
  'HMO / Grade A Domestic (BS 5839-6)',
  'Wireless Hybrid System',
  'Multi-Site Portfolio Takeover',
];

export function MarketingSite({
  user,
  onOpenPortal,
  onRequestGoogleSignIn,
}: MarketingSiteProps) {
  // Interactive BS 5839 Estimator state
  const [calcDevices, setCalcDevices] = useState<number>(60);
  const [calcTier, setCalcTier] = useState<'standard' | 'comprehensive' | 'quarterly'>('standard');

  // Lead / Survey Request form state
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [postcode, setPostcode] = useState('');
  const [systemType, setSystemType] = useState(SYSTEM_OPTIONS[0]);
  const [deviceEstimate, setDeviceEstimate] = useState('25 - 75 devices');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const visitsPerYear = calcTier === 'quarterly' ? 4 : 2;
  const baseAnnual =
    calcTier === 'standard'
      ? 260 + calcDevices * 3.5
      : calcTier === 'comprehensive'
        ? 420 + calcDevices * 5.2
        : 540 + calcDevices * 6.0;
  const estimatedAnnualGbp = Math.round(baseAnnual / 10) * 10;

  async function handleSurveySubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (companyName.trim().length < 2) {
      setFormError('Please enter your organisation or property name.');
      return;
    }
    if (contactName.trim().length < 2) {
      setFormError('Please enter a contact name.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Please provide a valid email address.');
      return;
    }
    if (phone.trim().length < 5) {
      setFormError('Please enter a contact telephone number.');
      return;
    }
    if (!isValidPostcode(postcode)) {
      setFormError('Please enter a valid UK postcode (e.g. BS36 2SA).');
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await onRequestGoogleSignIn();
        if (!activeUser) {
          setFormError(
            'Sign-in was cancelled. Please sign in with Google to submit and track your survey in the portal.',
          );
          setSubmitting(false);
          return;
        }
      }

      const id = await submitServiceInquiry({
        requesterUid: activeUser.uid,
        companyName,
        contactName,
        email,
        phone,
        postcode,
        systemType,
        deviceEstimate,
        notes,
      });

      setSubmittedId(id);
      setCompanyName('');
      setPhone('');
      setPostcode('');
      setNotes('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your survey request right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="bg-zinc-100">
      {/* BAND 1: DARK CHARCOAL HERO SECTION WITH CRIMSON PROOF STRIP */}
      <section className="bg-[#141417] text-white border-b border-zinc-800">
        <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium text-zinc-400 tracking-wide mb-4">
                  Bristol, Bath &amp; Swindon · Fire Alarm Servicing Division of Cabot Fire Ltd
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-white max-w-xl">
                  Honest BS 5839 fire alarm servicing with no lock-in contracts
                </h1>
                <p className="mt-5 text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl">
                  The same straightforward, dependable local service from{' '}
                  <a
                    href="https://cabotfire.co.uk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-medium underline underline-offset-2 hover:text-[#FF5A6B]"
                  >
                    CabotFire.co.uk
                  </a>
                  —now dedicated to your commercial fire alarms. Track every 6-monthly inspection,
                  service certificate, and due date in one integrated customer portal.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#book-survey"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Book Free Site Survey</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={onOpenPortal}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-zinc-800 border border-zinc-700 rounded-lg hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Customer Portal</span>
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-zinc-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
                <span>BS 5839-1 &amp; BS 5839-6 Compliant</span>
                <span aria-hidden="true">·</span>
                <span>No Long-Term Tie-Ins</span>
                <span aria-hidden="true">·</span>
                <span>
                  Call{' '}
                  <a
                    href="tel:07960999760"
                    className="font-mono text-white font-medium hover:text-[#FF5A6B]"
                  >
                    07960 999 760
                  </a>
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] lg:min-h-[440px] rounded-xl overflow-hidden border border-zinc-700 bg-zinc-900">
                <ResilientImage
                  src={withBase('src/assets/images/hero_fire_alarm_panel_1796503340914.jpg')}
                  alt="Commercial addressable fire alarm control panel mounted in a modern Bristol reception"
                  fallbackTitle="CabotFire Alarm Control Systems"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column CabotFire Crimson KPI/trust strip */}
          <div className="mt-10 rounded-xl bg-[#C81729] px-6 py-6 sm:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">No Lock-In</p>
              <p className="mt-1 text-sm text-red-50">
                Transparent pay-as-you-go or flexible servicing across the South West
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">6-Monthly</p>
              <p className="mt-1 text-sm text-red-50">
                BS 5839-1 planned inspections covering 100% of devices annually
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">Open Protocol</p>
              <p className="mt-1 text-sm text-red-50">
                Kentec, Advanced, Morley-IAS, C-TEC, Hochiki &amp; Apollo panels
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">Live Portal</p>
              <p className="mt-1 text-sm text-red-50">
                Next service due dates, digital logbooks, and fault tracking
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: WARM NEUTRAL SERVICES BENTO */}
      <section id="services" className="bg-zinc-100 border-b border-zinc-200">
        <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-[#C81729] mb-2">
              Fire Alarm Servicing &amp; Maintenance
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900">
              Straightforward compliance for Bristol businesses and landlords
            </h2>
            <p className="mt-3 text-base text-zinc-700 leading-relaxed">
              Just like our BS 5306 fire extinguisher servicing at CabotFire.co.uk, we never trap
              customers in rigid multi-year contracts—we earn your renewal through clear pricing
              and punctual engineer visits.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Card 1: Wide feature with photography */}
            <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold text-zinc-900">
                    01. Planned BS 5839-1 &amp; BS 5839-6 Servicing
                  </h3>
                  <p className="mt-3 text-sm text-zinc-600 leading-relaxed">
                    Every six-monthly or quarterly visit tests 50% (or 25%) of detectors, call
                    points, and sounders so 100% of your installation is certified every 12 months.
                    Standby batteries are load-tested and panel event logs are audited on site.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-100 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                  <span>Offices &amp; Retail</span>
                  <span aria-hidden="true">·</span>
                  <span>HMOs &amp; Landlords</span>
                  <span aria-hidden="true">·</span>
                  <span>Schools &amp; Public Buildings</span>
                </div>
              </div>
              <div className="md:col-span-5 min-h-[220px] bg-zinc-200">
                <ResilientImage
                  src={withBase('src/assets/images/service_detector_testing_1796503341021.jpg')}
                  alt="Fire alarm engineer testing ceiling optical smoke detector with telescopic test pole"
                  fallbackTitle="Detector Functional Testing"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Card 2: Diagnostics & Panel Maintenance */}
            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col justify-between">
              <div className="h-48 bg-zinc-200 border-b border-zinc-200">
                <ResilientImage
                  src={withBase('src/assets/images/service_panel_diagnostics_1796503341323.jpg')}
                  alt="Engineer measuring standby battery voltage on an addressable fire alarm panel"
                  fallbackTitle="Panel & Battery Diagnostics"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <h3 className="text-lg font-bold text-zinc-900">
                  02. Fault Finding &amp; Standby Battery Replacement
                </h3>
                <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                  Loop earth faults, false alarm isolation, and SLA battery replacements resolved
                  without proprietary lock-in. Log faults directly inside your portal for rapid
                  local attendance.
                </p>
              </div>
            </div>

            {/* Card 3: System Takeovers & Commissioning */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <Wrench className="w-5 h-5 text-[#E61E32] mb-4" aria-hidden="true" />
                <h3 className="text-lg font-bold text-zinc-900">
                  03. Free Takeover Surveys &amp; Re-Commissioning
                </h3>
                <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                  Unsure when your alarm was last tested or unhappy with rolling annual fees? We
                  provide a free, no-obligation Bristol &amp; South West site survey and clear
                  fixed servicing quote.
                </p>
              </div>
              <p className="mt-6 text-xs font-medium text-zinc-500">
                Combine with BS 5306 extinguisher checks in one visit
              </p>
            </div>

            {/* Card 4: Dark Charcoal Portal Value Proposition */}
            <div className="lg:col-span-2 bg-[#141417] text-white border border-zinc-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8">
                  <p className="text-xs font-semibold text-[#FF5A6B] mb-2">
                    Integrated Customer Portal
                  </p>
                  <h3 className="text-2xl font-bold tracking-tight text-white">
                    04. One schedule board for every property you manage
                  </h3>
                  <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
                    Replace paper logbooks sitting beside the control panel. Check when your next
                    6-monthly visit is due, request engineer attendance windows, report faults, and
                    download inspection certificate references whenever insurers ask.
                  </p>
                </div>
                <div className="md:col-span-4 flex md:justify-end">
                  <button
                    type="button"
                    onClick={onOpenPortal}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Access Portal</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3: CRISP WHITE PROOF + DARK CHARCOAL ESTIMATOR */}
      <section id="standards" className="bg-white border-b border-zinc-200">
        <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Bristol Case Proof & Inspection Scope */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#C81729] mb-2">
                  Proof &amp; Inspection Standard
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-900">
                  Every visit verified against BS 5839-1 Clause 45
                </h2>
                <p className="mt-3 text-sm sm:text-base text-zinc-600 leading-relaxed">
                  Serving commercial offices, landlords, retail premises, and schools across
                  Bristol, Bath, and Swindon, we record quantitative measurements at your panel
                  before signing off your digital inspection certificate.
                </p>
              </div>

              <div className="rounded-xl overflow-hidden border border-zinc-200 aspect-[4/3] bg-zinc-100">
                <ResilientImage
                  src={withBase('src/assets/images/bristol_commercial_site_1796503341363.jpg')}
                  alt="Contemporary brick and glass commercial office building at Bristol Harbourside"
                  fallbackTitle="Bristol Commercial Fire Alarm Maintenance"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-zinc-100 border border-zinc-200 rounded-lg">
                  <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 mb-1">
                    <ClipboardCheck className="w-4 h-4 text-[#E61E32] shrink-0" aria-hidden="true" />
                    <span>Device &amp; Loop Testing</span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Functional aerosol smoke and calibrated heat testing on all scheduled zone
                    devices plus manual call point key checks.
                  </p>
                </div>
                <div className="p-4 bg-zinc-100 border border-zinc-200 rounded-lg">
                  <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 mb-1">
                    <ShieldCheck className="w-4 h-4 text-[#E61E32] shrink-0" aria-hidden="true" />
                    <span>Standby Battery &amp; Sounders</span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    24-hour standby + 30-minute alarm load calculations, float voltage checks, and
                    minimum 65 dB(A) sounder audibility checks.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Dark Charcoal Interactive BS 5839 Maintenance Estimator */}
            <div className="lg:col-span-6 bg-[#141417] text-white border border-zinc-800 rounded-xl p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-zinc-800">
                <div>
                  <p className="text-xs font-medium text-[#FF5A6B]">Transparent Pricing Guide</p>
                  <h3 className="text-xl font-bold text-white mt-0.5">
                    Annual Servicing Estimator
                  </h3>
                </div>
                <CalendarCheck className="w-5 h-5 text-[#FF5A6B] shrink-0" aria-hidden="true" />
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <label htmlFor="device-slider" className="font-medium text-zinc-200">
                      Approximate Devices (Detectors, Call Points, Sounders)
                    </label>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {calcDevices} devices
                    </span>
                  </div>
                  <input
                    id="device-slider"
                    type="range"
                    min={10}
                    max={250}
                    step={5}
                    value={calcDevices}
                    onChange={(e) => setCalcDevices(Number(e.target.value))}
                    className="w-full accent-[#E61E32] cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-zinc-400 font-mono mt-1 tabular-nums">
                    <span>10</span>
                    <span>125</span>
                    <span>250</span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-zinc-200 mb-2">
                    Servicing Option (No Lock-In)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setCalcTier('standard')}
                      className={`px-3 py-2.5 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                        calcTier === 'standard'
                          ? 'bg-[#E61E32] text-white border-[#E61E32]'
                          : 'bg-zinc-900 text-zinc-200 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      <span className="block font-semibold">Standard 6-Monthly</span>
                      <span className={calcTier === 'standard' ? 'text-red-50' : 'text-zinc-400'}>
                        2 visits / year
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalcTier('comprehensive')}
                      className={`px-3 py-2.5 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                        calcTier === 'comprehensive'
                          ? 'bg-[#E61E32] text-white border-[#E61E32]'
                          : 'bg-zinc-900 text-zinc-200 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      <span className="block font-semibold">Comprehensive 24/7</span>
                      <span
                        className={calcTier === 'comprehensive' ? 'text-red-50' : 'text-zinc-400'}
                      >
                        2 visits + 4h SLA
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalcTier('quarterly')}
                      className={`px-3 py-2.5 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                        calcTier === 'quarterly'
                          ? 'bg-[#E61E32] text-white border-[#E61E32]'
                          : 'bg-zinc-900 text-zinc-200 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      <span className="block font-semibold">Quarterly High-Risk</span>
                      <span className={calcTier === 'quarterly' ? 'text-red-50' : 'text-zinc-400'}>
                        4 visits / year
                      </span>
                    </button>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-zinc-400">Guide Annual Maintenance Cost</p>
                    <p className="font-mono text-3xl font-bold text-white tabular-nums mt-1">
                      £{estimatedAnnualGbp}
                      <span className="text-sm font-normal text-zinc-400"> / year ex. VAT</span>
                    </p>
                    <p className="text-xs text-zinc-300 mt-1">
                      Includes {visitsPerYear} scheduled BS 5839 inspections &amp; Customer Portal
                      access
                    </p>
                  </div>
                  <a
                    href="#book-survey"
                    onClick={() => setDeviceEstimate(`${calcDevices} devices`)}
                    className="px-4 py-2.5 bg-[#E61E32] text-white text-sm font-semibold rounded-lg hover:bg-[#C81729] transition-colors whitespace-nowrap shrink-0 text-center"
                  >
                    Book Free Survey
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4: WARM ZINC SURVEY CAPTURE + CRIMSON/CHARCOAL CONTACT CARD */}
      <section id="book-survey" className="bg-zinc-100">
        <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#C81729] mb-2">
                  Free No-Obligation Survey
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-900">
                  Request a fire alarm servicing survey
                </h2>
                <p className="mt-3 text-base text-zinc-700 leading-relaxed">
                  Submit your building details to schedule a free site survey across Bristol, Bath,
                  Swindon, or the surrounding South West. Your request is logged straight into your
                  Cabot Customer Portal.
                </p>
              </div>

              <div className="bg-[#141417] text-white rounded-xl p-6 space-y-4 border border-zinc-800">
                <div className="flex items-start gap-3">
                  <PhoneCall className="w-5 h-5 text-[#FF5A6B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-zinc-400">Direct Bristol Team</p>
                    <a
                      href="tel:07960999760"
                      className="text-base font-mono font-semibold text-white tabular-nums hover:text-[#FF5A6B]"
                    >
                      07960 999 760
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#FF5A6B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-zinc-400">Email</p>
                    <a
                      href="mailto:contact@CabotFire.co.uk"
                      className="text-sm font-medium text-white hover:text-[#FF5A6B]"
                    >
                      contact@CabotFire.co.uk
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#FF5A6B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-zinc-400">Bristol Office</p>
                    <p className="text-sm text-zinc-200">
                      23 Bell Road, Coalpit Heath, Bristol, BS36 2SA
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800 text-xs text-zinc-400 leading-relaxed">
                  Need BS 5306 fire extinguisher servicing, fire risk assessments, or staff
                  training? Visit our main site at{' '}
                  <a
                    href="https://cabotfire.co.uk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white font-medium underline underline-offset-2 hover:text-[#FF5A6B]"
                  >
                    cabotfire.co.uk
                  </a>
                  .
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 sm:p-8">
              {submittedId ? (
                <div className="py-6">
                  <div className="flex items-center gap-2.5 text-emerald-700 mb-3">
                    <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <h3 className="text-xl font-bold text-zinc-900">
                      Survey Request Logged in Your Portal
                    </h3>
                  </div>
                  <p className="text-sm text-zinc-600 leading-relaxed mb-2">
                    Reference <span className="font-mono text-zinc-900">{submittedId}</span> has
                    been received by Cabot Fire.
                  </p>
                  <p className="text-sm text-zinc-600 leading-relaxed mb-6">
                    You can now view your request status, register additional sites, and manage
                    inspection schedules inside the Customer Portal.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={onOpenPortal}
                      className="px-4 py-2.5 bg-[#E61E32] text-white text-sm font-semibold rounded-lg hover:bg-[#C81729] transition-colors cursor-pointer"
                    >
                      View in Customer Portal
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubmittedId(null)}
                      className="px-4 py-2.5 bg-zinc-100 text-zinc-800 text-sm font-medium rounded-lg hover:bg-zinc-200 transition-colors cursor-pointer"
                    >
                      Submit Another Site
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSurveySubmit} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="survey-company"
                        className="block text-xs font-semibold text-zinc-700 mb-1.5"
                      >
                        Company or Premises Name
                      </label>
                      <input
                        id="survey-company"
                        type="text"
                        required
                        maxLength={120}
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Clifton Harbour Properties"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="survey-contact"
                        className="block text-xs font-semibold text-zinc-700 mb-1.5"
                      >
                        Contact Name
                      </label>
                      <input
                        id="survey-contact"
                        type="text"
                        required
                        maxLength={100}
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-1">
                      <label
                        htmlFor="survey-email"
                        className="block text-xs font-semibold text-zinc-700 mb-1.5"
                      >
                        Work Email
                      </label>
                      <input
                        id="survey-email"
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.co.uk"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label
                        htmlFor="survey-phone"
                        className="block text-xs font-semibold text-zinc-700 mb-1.5"
                      >
                        Telephone
                      </label>
                      <input
                        id="survey-phone"
                        type="tel"
                        required
                        maxLength={40}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="07960 000 000"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label
                        htmlFor="survey-postcode"
                        className="block text-xs font-semibold text-zinc-700 mb-1.5"
                      >
                        Site Postcode
                      </label>
                      <input
                        id="survey-postcode"
                        type="text"
                        required
                        maxLength={16}
                        value={postcode}
                        onChange={(e) => setPostcode(e.target.value)}
                        placeholder="BS36 2SA"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg uppercase focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="survey-system"
                        className="block text-xs font-semibold text-zinc-700 mb-1.5"
                      >
                        Fire Alarm System Type
                      </label>
                      <select
                        id="survey-system"
                        value={systemType}
                        onChange={(e) => setSystemType(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
                      >
                        {SYSTEM_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="survey-devices"
                        className="block text-xs font-semibold text-zinc-700 mb-1.5"
                      >
                        Approximate Device Count
                      </label>
                      <input
                        id="survey-devices"
                        type="text"
                        maxLength={40}
                        value={deviceEstimate}
                        onChange={(e) => setDeviceEstimate(e.target.value)}
                        placeholder="e.g. 45 devices"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="survey-notes"
                      className="block text-xs font-semibold text-zinc-700 mb-1.5"
                    >
                      Panel Make, Current Issues, or Preferred Access Window
                    </label>
                    <textarea
                      id="survey-notes"
                      rows={3}
                      maxLength={800}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Kentec Syncro panel showing Zone 2 fault; due for 6-monthly BS 5839 test next month."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-zinc-900"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs font-medium text-[#C81729]" role="alert">
                      {formError}
                    </p>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <p className="text-xs text-zinc-500">
                      {user
                        ? `Submitting as ${user.email}`
                        : 'Sign in with Google on submit so you can track this survey in the portal.'}
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-3 bg-[#E61E32] text-white text-sm font-semibold rounded-lg hover:bg-[#C81729] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {submitting
                        ? 'Submitting Request...'
                        : user
                          ? 'Submit Survey Request'
                          : 'Sign In & Submit Survey'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 5: DARK CHARCOAL FOOTER WITH WHITE CABOTFIRE LOGO */}
      <footer className="bg-[#141417] text-zinc-300 border-t border-zinc-800">
        <div className="max-w-[1280px] mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <img
              src={CABOT_LOGO_WHITE_URL}
              alt="CabotFire"
              className="h-10 w-auto object-contain"
            />
            <p className="text-xs text-zinc-400 mt-3">
              Cabot Fire Ltd · 23 Bell Road, Coalpit Heath, Bristol, BS36 2SA ·{' '}
              <a href="tel:07960999760" className="font-mono text-zinc-200 hover:text-white">
                07960 999 760
              </a>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <a href="#services" className="hover:text-white transition-colors">
              Services
            </a>
            <a href="#standards" className="hover:text-white transition-colors">
              BS 5839 Standards
            </a>
            <button
              type="button"
              onClick={onOpenPortal}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Customer Portal
            </button>
            <a
              href="https://cabotfire.co.uk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-white font-semibold hover:text-[#FF5A6B] transition-colors"
            >
              <span>CabotFire.co.uk</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
