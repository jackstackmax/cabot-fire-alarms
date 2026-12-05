import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Building2,
  CalendarClock,
  ClipboardList,
  LogOut,
  Plus,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AlarmSite,
  ComplianceStatus,
  InquiryStatus,
  ServiceInquiry,
  UserPrivateContact,
  UserProfile,
} from '../types/portal';
import {
  createAlarmSite,
  ensureUserAccount,
  fetchServiceInquiries,
  fetchSites,
  seedSampleBristolPortfolio,
  updateInquiryStatusAsEngineer,
  updateUserProfileDetails,
  type CreateSiteInput,
} from '../lib/portalService';
import { daysUntilDue, formatUkDate } from '../lib/validation';
import { ComplianceBadge } from './ComplianceBadge';
import { RegisterSiteModal } from './PortalModals';
import { SiteDetailView } from './SiteDetailView';
import { CABOT_LOGO_URL } from '../lib/assets';

interface CustomerPortalProps {
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<User | null>;
  onSignOut: () => Promise<void>;
  onBackToWebsite: () => void;
}

type PortalNavTab = 'schedule' | 'inquiries' | 'account';
type StatusFilter = 'All' | ComplianceStatus;

export function CustomerPortal({
  user,
  authReady,
  onSignIn,
  onSignOut,
  onBackToWebsite,
}: CustomerPortalProps) {
  const [navTab, setNavTab] = useState<PortalNavTab>('schedule');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [contact, setContact] = useState<UserPrivateContact | null>(null);
  const [isEngineer, setIsEngineer] = useState(false);

  const [sites, setSites] = useState<AlarmSite[]>([]);
  const [inquiries, setInquiries] = useState<ServiceInquiry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  // Account settings form
  const [accountName, setAccountName] = useState('');
  const [accountCompany, setAccountCompany] = useState('');
  const [accountPhone, setAccountPhone] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountSavedMsg, setAccountSavedMsg] = useState<string | null>(null);

  async function loadPortalData(activeUser: User) {
    setLoadingData(true);
    try {
      const account = await ensureUserAccount(activeUser);
      setProfile(account.profile);
      setContact(account.contact);
      setIsEngineer(account.isEngineer);

      setAccountName(account.profile.displayName);
      setAccountCompany(account.profile.companyName);
      setAccountPhone(account.contact.phone);
      setAccountEmail(account.contact.email);

      const [siteList, inquiryList] = await Promise.all([
        fetchSites(activeUser.uid, account.isEngineer),
        fetchServiceInquiries(activeUser.uid, account.isEngineer),
      ]);
      setSites(siteList);
      setInquiries(inquiryList);
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (!authReady || !user) return;
    void loadPortalData(user);
  }, [authReady, user]);

  const selectedSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId) || null,
    [sites, selectedSiteId],
  );

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sites.filter((s) => {
      const matchesStatus = statusFilter === 'All' || s.complianceStatus === statusFilter;
      const matchesSearch =
        !q ||
        s.siteName.toLowerCase().includes(q) ||
        s.postcode.toLowerCase().includes(q) ||
        s.panelManufacturer.toLowerCase().includes(q) ||
        s.ownerCompany.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [sites, searchQuery, statusFilter]);

  const metrics = useMemo(() => {
    const total = sites.length;
    const compliant = sites.filter((s) => s.complianceStatus === 'Compliant').length;
    const dueSoon = sites.filter((s) => s.complianceStatus === 'Due Soon').length;
    const actionNeeded = sites.filter(
      (s) => s.complianceStatus === 'Overdue' || s.complianceStatus === 'Remedial Required',
    ).length;
    return { total, compliant, dueSoon, actionNeeded };
  }, [sites]);

  async function handleCreateSite(input: CreateSiteInput) {
    if (!user) return;
    await createAlarmSite(input);
    const updated = await fetchSites(user.uid, isEngineer);
    setSites(updated);
  }

  async function handleLoadSamplePortfolio() {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSampleBristolPortfolio(user, profile?.companyName || 'Harbourside Estates Ltd');
      const updated = await fetchSites(user.uid, isEngineer);
      setSites(updated);
    } finally {
      setSeeding(false);
    }
  }

  async function handleUpdateInquiryStatus(inquiryId: string, status: InquiryStatus) {
    if (!user) return;
    await updateInquiryStatusAsEngineer(inquiryId, status);
    const updated = await fetchServiceInquiries(user.uid, isEngineer);
    setInquiries(updated);
  }

  async function handleSaveAccount(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingAccount(true);
    setAccountSavedMsg(null);
    try {
      await updateUserProfileDetails(
        user.uid,
        accountName,
        accountCompany,
        accountPhone,
        accountEmail,
      );
      setAccountSavedMsg('Account contact details updated.');
      await loadPortalData(user);
    } finally {
      setSavingAccount(false);
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm text-slate-600">Connecting to Cabot Fire Alarms portal...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-zinc-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-xl p-8">
          <img
            src={CABOT_LOGO_URL}
            alt="CabotFire"
            className="h-10 w-auto object-contain -ml-1 mb-4"
          />
          <h1 className="font-display text-2xl font-bold text-zinc-900">
            Customer &amp; Engineer Service Portal
          </h1>
          <p className="mt-2.5 text-sm text-zinc-600 leading-relaxed">
            Sign in with your Google account to view BS 5839 service schedules, download inspection
            certificate references, report panel faults, and track free site surveys.
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="w-full py-3 px-4 bg-[#E61E32] text-white text-sm font-semibold rounded-lg hover:bg-[#C81729] transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={onBackToWebsite}
              className="w-full py-2.5 px-4 bg-zinc-100 text-zinc-700 text-sm font-medium rounded-lg hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 flex flex-col justify-between">
        <div className="p-4 lg:p-5">
          <div className="pb-4 mb-4 border-b border-slate-200">
            <p className="text-xs font-medium text-slate-500">
              {isEngineer ? 'Engineer Dispatch Console' : 'Client Compliance Portal'}
            </p>
            <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">
              {profile?.companyName || 'Cabot Client'}
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setNavTab('schedule');
                setSelectedSiteId(null);
              }}
              className={`inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                navTab === 'schedule'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Service Schedule</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNavTab('inquiries');
                setSelectedSiteId(null);
              }}
              className={`inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                navTab === 'inquiries'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Survey Requests ({inquiries.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNavTab('account');
                setSelectedSiteId(null);
              }}
              className={`inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                navTab === 'account'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Account &amp; Contacts</span>
            </button>
          </nav>
        </div>

        <div className="hidden lg:block p-5 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {profile?.displayName || user.displayName}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{contact?.email || user.email}</p>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-700 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 p-5 sm:p-8 max-w-[1200px]">
        {/* Breadcrumb Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Cabot Portal</span>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-semibold">
              {navTab === 'schedule'
                ? selectedSite
                  ? `Service Schedule / ${selectedSite.siteName}`
                  : 'Service Schedule'
                : navTab === 'inquiries'
                  ? 'Survey Requests'
                  : 'Account & Contacts'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {navTab === 'schedule' && !selectedSite && (
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Register Site</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {navTab === 'schedule' && selectedSite ? (
          <SiteDetailView
            site={selectedSite}
            uid={user.uid}
            userDisplayName={profile?.displayName || user.displayName || 'Cabot Engineer'}
            isEngineer={isEngineer}
            onBack={() => setSelectedSiteId(null)}
            onSiteUpdated={async () => {
              const updated = await fetchSites(user.uid, isEngineer);
              setSites(updated);
            }}
          />
        ) : navTab === 'schedule' ? (
          <div className="space-y-6">
            {/* 4-column metric strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Monitored Sites</p>
                <p className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metrics.total}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">BS 5839 Compliant</p>
                <p className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                  {metrics.compliant}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Due Within 30 Days</p>
                <p className="font-mono text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                  {metrics.dueSoon}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">Overdue / Remedial</p>
                <p className="font-mono text-2xl font-bold text-red-700 mt-1 tabular-nums">
                  {metrics.actionNeeded}
                </p>
              </div>
            </div>

            {/* Search & Segmented Filter Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search site, postcode, or panel..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                {(['All', 'Compliant', 'Due Soon', 'Overdue', 'Remedial Required'] as StatusFilter[]).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === tab
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab}
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Schedule Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {loadingData ? (
                <div className="divide-y divide-slate-200">
                  {[1, 2, 3].map((row) => (
                    <div key={row} className="p-4 flex items-center justify-between gap-4">
                      <div className="h-4 w-48 bg-slate-100 rounded animate-pulse" />
                      <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
                      <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : sites.length === 0 ? (
                <div className="p-12 text-center max-w-lg mx-auto">
                  <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-slate-900">
                    No fire alarm sites registered yet
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Add your first property and control panel to track 6-monthly BS 5839-1 due
                    dates, or load a sample Bristol portfolio to preview the schedule workflow.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowRegisterModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Register First Site</span>
                    </button>
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={() => void handleLoadSamplePortfolio()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-60 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-red-700" aria-hidden="true" />
                      <span>{seeding ? 'Loading Sample Sites...' : 'Load Sample Bristol Portfolio'}</span>
                    </button>
                  </div>
                </div>
              ) : filteredSites.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-600">
                  No sites match your current search or compliance filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-4">Premises &amp; Postcode</th>
                        <th className="py-3 px-4">Panel &amp; Category</th>
                        <th className="py-3 px-4 text-right">Devices</th>
                        <th className="py-3 px-4">Last Service</th>
                        <th className="py-3 px-4">Next Due</th>
                        <th className="py-3 px-4">Compliance</th>
                        <th className="py-3 px-4 text-right">Schedule</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredSites.map((site) => {
                        const delta = daysUntilDue(site.nextServiceDue);
                        return (
                          <tr
                            key={site.id}
                            onClick={() => setSelectedSiteId(site.id)}
                            className="hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-slate-900">{site.siteName}</p>
                              <p className="text-xs text-slate-500">
                                {site.ownerCompany} ·{' '}
                                <span className="font-mono text-slate-700">{site.postcode}</span>
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-xs font-medium text-slate-900">
                                {site.panelManufacturer}
                              </p>
                              <p className="text-xs text-slate-500">
                                {site.systemType} · Cat {site.systemCategory}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                              {site.deviceCount}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                              {formatUkDate(site.lastServiceDate)}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatUkDate(site.nextServiceDue)}
                              </p>
                              {delta !== null && (
                                <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                                  {delta < 0 ? `${Math.abs(delta)}d overdue` : `in ${delta}d`}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <ComplianceBadge status={site.complianceStatus} />
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSiteId(site.id);
                                }}
                                className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-md hover:bg-slate-200 cursor-pointer"
                              >
                                Manage
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : navTab === 'inquiries' ? (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {inquiries.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-slate-900">No survey requests logged</p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Submit a maintenance survey from the website to track quotation and attendance
                  status here.
                </p>
                <button
                  type="button"
                  onClick={onBackToWebsite}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] cursor-pointer"
                >
                  Request a Maintenance Survey
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Company &amp; Postcode</th>
                      <th className="py-3 px-4">System &amp; Devices</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Notes</th>
                      <th className="py-3 px-4">Status</th>
                      {isEngineer && <th className="py-3 px-4 text-right">Update</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {inquiries.map((inq) => (
                      <tr key={inq.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-900">{inq.companyName}</p>
                          <p className="font-mono text-xs text-slate-500">{inq.postcode}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="font-medium text-slate-900">{inq.systemType}</p>
                          <p className="text-slate-500">{inq.deviceEstimate}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">
                          <p className="font-medium text-slate-900">{inq.contactName}</p>
                          <p className="font-mono">{inq.phone}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                          {inq.notes || 'No notes provided'}
                        </td>
                        <td className="py-3.5 px-4">
                          <ComplianceBadge status={inq.status} />
                        </td>
                        {isEngineer && (
                          <td className="py-3.5 px-4 text-right">
                            <select
                              value={inq.status}
                              onChange={(e) =>
                                void handleUpdateInquiryStatus(
                                  inq.id,
                                  e.target.value as InquiryStatus,
                                )
                              }
                              className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md"
                            >
                              <option value="New">New</option>
                              <option value="Survey Booked">Survey Booked</option>
                              <option value="Quoted">Quoted</option>
                              <option value="Converted">Converted</option>
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-xl">
            <h2 className="text-lg font-bold text-slate-900">Portal Contact &amp; Organisation</h2>
            <p className="text-xs text-slate-500 mt-1">
              Keep your primary compliance contact details current for automated visit reminders.
            </p>
            <form onSubmit={handleSaveAccount} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Organisation Name
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={accountCompany}
                  onChange={(e) => setAccountCompany(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={accountEmail}
                    onChange={(e) => setAccountEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    maxLength={40}
                    value={accountPhone}
                    onChange={(e) => setAccountPhone(e.target.value)}
                    placeholder="07960 000 000"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {accountSavedMsg && (
                <p className="text-xs font-medium text-emerald-700">{accountSavedMsg}</p>
              )}

              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Role: <strong className="text-slate-800">{isEngineer ? 'Engineer / Admin' : 'Customer'}</strong>
                </span>
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {savingAccount ? 'Saving...' : 'Save Contact Details'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {showRegisterModal && (
        <RegisterSiteModal
          ownerId={user.uid}
          defaultCompany={profile?.companyName || ''}
          defaultContact={profile?.displayName || user.displayName || ''}
          defaultPhone={contact?.phone || ''}
          onClose={() => setShowRegisterModal(false)}
          onSubmit={handleCreateSite}
        />
      )}
    </div>
  );
}
