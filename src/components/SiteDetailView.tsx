import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  FileCheck2,
  Wrench,
} from 'lucide-react';
import type {
  AlarmSite,
  FaultReport,
  FaultSeverity,
  FaultStatus,
  ServiceVisit,
  VisitType,
} from '../types/portal';
import {
  bookServiceVisit,
  completeVisitAsEngineer,
  fetchSiteFaults,
  fetchSiteVisits,
  logFaultReport,
  updateFaultAsEngineer,
  updateVisitCustomerSchedule,
  updateVisitStatusAsEngineer,
} from '../lib/portalService';
import { daysUntilDue, formatUkDate } from '../lib/validation';
import { ComplianceBadge } from './ComplianceBadge';
import {
  BookVisitModal,
  CertificateModal,
  CompleteVisitModal,
  ReportFaultModal,
} from './PortalModals';

interface SiteDetailViewProps {
  site: AlarmSite;
  uid: string;
  userDisplayName: string;
  isEngineer: boolean;
  onBack: () => void;
  onSiteUpdated: () => Promise<void>;
}

export function SiteDetailView({
  site,
  uid,
  userDisplayName,
  isEngineer,
  onBack,
  onSiteUpdated,
}: SiteDetailViewProps) {
  const [visits, setVisits] = useState<ServiceVisit[]>([]);
  const [faults, setFaults] = useState<FaultReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'visits' | 'faults'>('visits');

  const [showBookModal, setShowBookModal] = useState(false);
  const [showFaultModal, setShowFaultModal] = useState(false);
  const [visitToComplete, setVisitToComplete] = useState<ServiceVisit | null>(null);
  const [certVisit, setCertVisit] = useState<ServiceVisit | null>(null);

  // Engineer fault resolution inline editing
  const [editingFaultId, setEditingFaultId] = useState<string | null>(null);
  const [faultStatusDraft, setFaultStatusDraft] = useState<FaultStatus>('Engineer Assigned');
  const [faultNotesDraft, setFaultNotesDraft] = useState('');

  async function loadDetails() {
    setLoading(true);
    try {
      const [v, f] = await Promise.all([
        fetchSiteVisits(site.id, uid, isEngineer),
        fetchSiteFaults(site.id, uid, isEngineer),
      ]);
      setVisits(v);
      setFaults(f);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.id, uid, isEngineer]);

  const dueDelta = daysUntilDue(site.nextServiceDue);

  async function handleBookVisit(visitType: VisitType, scheduledDate: string) {
    await bookServiceVisit({
      siteId: site.id,
      ownerId: site.ownerId,
      visitType,
      scheduledDate,
    });
    await loadDetails();
  }

  async function handleCancelVisit(visit: ServiceVisit) {
    await updateVisitCustomerSchedule({
      siteId: site.id,
      visitId: visit.id,
      scheduledDate: visit.scheduledDate,
      status: 'Cancelled',
    });
    await loadDetails();
  }

  async function handleEngineerConfirmVisit(visit: ServiceVisit) {
    await updateVisitStatusAsEngineer({
      siteId: site.id,
      visitId: visit.id,
      status: 'Confirmed',
      engineerName: userDisplayName || 'Cabot Engineer',
    });
    await loadDetails();
  }

  async function handleCompleteVisit(payload: {
    engineerName: string;
    completedDate: string;
    devicesTested: number;
    batteryVoltageOk: boolean;
    sounderDbOk: boolean;
    certificateRef: string;
    findingsSummary: string;
    defectsCount: number;
  }) {
    if (!visitToComplete) return;
    await completeVisitAsEngineer({
      site,
      visitId: visitToComplete.id,
      ...payload,
    });
    await Promise.all([loadDetails(), onSiteUpdated()]);
  }

  async function handleLogFault(
    zoneOrDevice: string,
    severity: FaultSeverity,
    description: string,
  ) {
    await logFaultReport({
      siteId: site.id,
      ownerId: site.ownerId,
      reportedByUid: uid,
      zoneOrDevice,
      severity,
      description,
    });
    await loadDetails();
  }

  async function handleSaveFaultTriage(faultId: string) {
    await updateFaultAsEngineer({
      siteId: site.id,
      faultId,
      status: faultStatusDraft,
      engineerNotes: faultNotesDraft,
    });
    setEditingFaultId(null);
    await loadDetails();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Sites</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFaultModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
            <span>Report Panel Fault</span>
          </button>
          <button
            type="button"
            onClick={() => setShowBookModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Request Service Visit</span>
          </button>
        </div>
      </div>

      {/* Site Summary Surface */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">{site.siteName}</h2>
              <ComplianceBadge status={site.complianceStatus} />
            </div>
            <p className="text-sm text-slate-600 mt-1">
              {site.addressLine} · <span className="font-mono text-slate-900">{site.postcode}</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {site.ownerCompany} · Site Contact: {site.siteContactName} ({site.siteContactPhone})
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Agreement Tier</p>
            <p className="text-sm font-semibold text-slate-900">{site.contractTier}</p>
            <p className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">
              {site.serviceFrequencyMonths}-monthly BS 5839 interval
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-500">Control Panel</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{site.panelManufacturer}</p>
            <p className="text-xs text-slate-600 mt-0.5">
              {site.systemType} · Category {site.systemCategory}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Protected Inventory</p>
            <p className="text-sm font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {site.deviceCount} devices · {site.zoneCount} zones
            </p>
            <p className="text-xs text-slate-600 mt-0.5">Detectors, call points &amp; sounders</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Last Certified Service</p>
            <p className="text-sm font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {formatUkDate(site.lastServiceDate)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Next Service Due</p>
            <p className="text-sm font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {formatUkDate(site.nextServiceDue)}
            </p>
            {dueDelta !== null && (
              <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                {dueDelta < 0
                  ? `${Math.abs(dueDelta)} days overdue`
                  : `${dueDelta} days remaining`}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('visits')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'visits'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Service Visits &amp; Certificates ({visits.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('faults')}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'faults'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Fault Reports &amp; Remedials ({faults.length})
        </button>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
          Loading site inspection history...
        </div>
      ) : activeTab === 'visits' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {visits.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">
                No service visits recorded for this site yet
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Request an engineer attendance window to schedule your next BS 5839 inspection.
              </p>
              <button
                type="button"
                onClick={() => setShowBookModal(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 cursor-pointer"
              >
                Request Service Visit
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Visit Type</th>
                    <th className="py-3 px-4">Scheduled</th>
                    <th className="py-3 px-4">Engineer</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Certificate / Notes</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {visits.map((visit) => (
                    <tr key={visit.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-medium text-slate-900">{visit.visitType}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {formatUkDate(visit.scheduledDate)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">{visit.engineerName}</td>
                      <td className="py-3.5 px-4">
                        <ComplianceBadge status={visit.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                        {visit.certificateRef ? (
                          <span className="font-mono text-slate-900">{visit.certificateRef}</span>
                        ) : (
                          <span>Pending attendance</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {visit.status === 'Completed' && (
                            <button
                              type="button"
                              onClick={() => setCertVisit(visit)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-800 bg-slate-100 rounded-md hover:bg-slate-200 cursor-pointer"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Certificate</span>
                            </button>
                          )}

                          {isEngineer && visit.status === 'Scheduled' && (
                            <button
                              type="button"
                              onClick={() => void handleEngineerConfirmVisit(visit)}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-800 bg-slate-100 rounded-md hover:bg-slate-200 cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}

                          {isEngineer &&
                            (visit.status === 'Scheduled' ||
                              visit.status === 'Confirmed' ||
                              visit.status === 'In Progress') && (
                              <button
                                type="button"
                                onClick={() => setVisitToComplete(visit)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Certify</span>
                              </button>
                            )}

                          {!isEngineer && visit.status === 'Scheduled' && (
                            <button
                              type="button"
                              onClick={() => void handleCancelVisit(visit)}
                              className="px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {faults.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">No open or historical faults</p>
              <p className="text-xs text-slate-500 mt-1">
                If your panel displays a fault indicator or false alarm, log it here for engineer
                dispatch.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {faults.map((fault) => (
                <div key={fault.id} className="p-5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-sm font-bold text-slate-900">{fault.zoneOrDevice}</p>
                        <ComplianceBadge status={fault.severity} />
                        <ComplianceBadge status={fault.status} />
                      </div>
                      <p className="text-sm text-slate-700 mt-1.5">{fault.description}</p>
                      {fault.engineerNotes && (
                        <p className="text-xs text-slate-600 mt-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                          <span className="font-semibold text-slate-800">Engineer Notes:</span>{' '}
                          {fault.engineerNotes}
                        </p>
                      )}
                    </div>

                    {isEngineer && editingFaultId !== fault.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFaultId(fault.id);
                          setFaultStatusDraft(fault.status);
                          setFaultNotesDraft(fault.engineerNotes);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer shrink-0"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Update Fault</span>
                      </button>
                    )}
                  </div>

                  {isEngineer && editingFaultId === fault.id && (
                    <div className="mt-2 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Fault Status
                          </label>
                          <select
                            value={faultStatusDraft}
                            onChange={(e) => setFaultStatusDraft(e.target.value as FaultStatus)}
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          >
                            <option value="Open">Open</option>
                            <option value="Engineer Assigned">Engineer Assigned</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Engineer Resolution Notes
                          </label>
                          <input
                            type="text"
                            maxLength={600}
                            value={faultNotesDraft}
                            onChange={(e) => setFaultNotesDraft(e.target.value)}
                            placeholder="e.g. Replaced optical chamber and cleared Zone 4 loop fault."
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingFaultId(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveFaultTriage(fault.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                        >
                          Save Update
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showBookModal && (
        <BookVisitModal
          site={site}
          onClose={() => setShowBookModal(false)}
          onSubmit={handleBookVisit}
        />
      )}

      {showFaultModal && (
        <ReportFaultModal
          site={site}
          onClose={() => setShowFaultModal(false)}
          onSubmit={handleLogFault}
        />
      )}

      {visitToComplete && (
        <CompleteVisitModal
          site={site}
          visit={visitToComplete}
          defaultEngineer={userDisplayName || 'Cabot Lead Engineer'}
          onClose={() => setVisitToComplete(null)}
          onSubmit={handleCompleteVisit}
        />
      )}

      {certVisit && (
        <CertificateModal site={site} visit={certVisit} onClose={() => setCertVisit(null)} />
      )}
    </div>
  );
}
