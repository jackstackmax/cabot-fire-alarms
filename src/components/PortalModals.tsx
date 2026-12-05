import { useState, type FormEvent } from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import type {
  AlarmSite,
  ContractTier,
  FaultSeverity,
  ServiceVisit,
  SystemCategory,
  SystemType,
  VisitType,
} from '../types/portal';
import { formatUkDate, isValidPostcode } from '../lib/validation';
import type { CreateSiteInput } from '../lib/portalService';
import { CABOT_LOGO_URL } from '../lib/assets';

const CATEGORIES: SystemCategory[] = [
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'M',
  'P1',
  'P2',
  'BS 5839-6 Grade A',
  'BS 5839-6 Grade D',
];

const SYSTEM_TYPES: SystemType[] = ['Addressable', 'Conventional', 'Two-Wire', 'Wireless Hybrid'];
const CONTRACT_TIERS: ContractTier[] = [
  'Standard 6-Monthly',
  'Comprehensive 24/7',
  'Quarterly High-Risk',
];

export function RegisterSiteModal({
  ownerId,
  defaultCompany,
  defaultContact,
  defaultPhone,
  onClose,
  onSubmit,
}: {
  ownerId: string;
  defaultCompany: string;
  defaultContact: string;
  defaultPhone: string;
  onClose: () => void;
  onSubmit: (input: CreateSiteInput) => Promise<void>;
}) {
  const [ownerCompany, setOwnerCompany] = useState(defaultCompany);
  const [siteName, setSiteName] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [postcode, setPostcode] = useState('');
  const [siteContactName, setSiteContactName] = useState(defaultContact);
  const [siteContactPhone, setSiteContactPhone] = useState(defaultPhone || '0117 496 0000');
  const [panelManufacturer, setPanelManufacturer] = useState('Kentec Syncro AS');
  const [systemCategory, setSystemCategory] = useState<SystemCategory>('L2');
  const [systemType, setSystemType] = useState<SystemType>('Addressable');
  const [deviceCount, setDeviceCount] = useState(40);
  const [zoneCount, setZoneCount] = useState(8);
  const [serviceFrequencyMonths, setServiceFrequencyMonths] = useState<3 | 6 | 12>(6);
  const [lastServiceDate, setLastServiceDate] = useState(
    new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [contractTier, setContractTier] = useState<ContractTier>('Standard 6-Monthly');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (siteName.trim().length < 2 || addressLine.trim().length < 4) {
      setError('Please enter a valid site name and street address.');
      return;
    }
    if (!isValidPostcode(postcode)) {
      setError('Please enter a valid UK postcode.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        ownerId,
        ownerCompany: ownerCompany || 'Registered Client',
        siteName,
        addressLine,
        postcode,
        siteContactName: siteContactName || 'Site Manager',
        siteContactPhone: siteContactPhone || '0117 496 0000',
        panelManufacturer,
        systemCategory,
        systemType,
        deviceCount,
        zoneCount,
        serviceFrequencyMonths,
        lastServiceDate,
        contractTier,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not register site.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Register Fire Alarm Premises</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Add a building and panel configuration to track BS 5839 service intervals
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Site Name</label>
              <input
                type="text"
                required
                maxLength={120}
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                placeholder="e.g. Temple Quay House"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Client Organisation</label>
              <input
                type="text"
                required
                maxLength={120}
                value={ownerCompany}
                onChange={(e) => setOwnerCompany(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
              <input
                type="text"
                required
                maxLength={200}
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="e.g. 2 The Square, Temple Quay, Bristol"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Postcode</label>
              <input
                type="text"
                required
                maxLength={16}
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                placeholder="BS1 6DG"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg uppercase focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">On-Site Contact</label>
              <input
                type="text"
                required
                maxLength={100}
                value={siteContactName}
                onChange={(e) => setSiteContactName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Site Telephone</label>
              <input
                type="tel"
                required
                maxLength={40}
                value={siteContactPhone}
                onChange={(e) => setSiteContactPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Panel Make &amp; Model</label>
              <input
                type="text"
                required
                maxLength={80}
                value={panelManufacturer}
                onChange={(e) => setPanelManufacturer(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">BS 5839 Category</label>
              <select
                value={systemCategory}
                onChange={(e) => setSystemCategory(e.target.value as SystemCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Architecture</label>
              <select
                value={systemType}
                onChange={(e) => setSystemType(e.target.value as SystemType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              >
                {SYSTEM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Devices</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={deviceCount}
                onChange={(e) => setDeviceCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Zones</label>
              <input
                type="number"
                min={1}
                max={512}
                value={zoneCount}
                onChange={(e) => setZoneCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Interval</label>
              <select
                value={serviceFrequencyMonths}
                onChange={(e) => setServiceFrequencyMonths(Number(e.target.value) as 3 | 6 | 12)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              >
                <option value={6}>6 Months</option>
                <option value={3}>3 Months</option>
                <option value={12}>12 Months</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Last Serviced</label>
              <input
                type="date"
                value={lastServiceDate}
                onChange={(e) => setLastServiceDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Service Agreement Tier</label>
            <select
              value={contractTier}
              onChange={(e) => setContractTier(e.target.value as ContractTier)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            >
              {CONTRACT_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving Site...' : 'Save Premises'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BookVisitModal({
  site,
  onClose,
  onSubmit,
}: {
  site: AlarmSite;
  onClose: () => void;
  onSubmit: (visitType: VisitType, scheduledDate: string) => Promise<void>;
}) {
  const [visitType, setVisitType] = useState<VisitType>('Routine 6-Monthly');
  const [scheduledDate, setScheduledDate] = useState(
    site.nextServiceDue && site.nextServiceDue !== 'Pending'
      ? site.nextServiceDue
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(visitType, scheduledDate);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">Request Service Visit</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-slate-600">
            Site: <strong className="text-slate-900">{site.siteName}</strong> ({site.postcode})
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Type</label>
            <select
              value={visitType}
              onChange={(e) => setVisitType(e.target.value as VisitType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            >
              <option value="Routine 6-Monthly">Routine 6-Monthly</option>
              <option value="Quarterly Inspection">Quarterly Inspection</option>
              <option value="Emergency Callout">Emergency Callout</option>
              <option value="Remedial Works">Remedial Works</option>
              <option value="Commissioning">Commissioning</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Attendance Date
            </label>
            <input
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Booking...' : 'Submit Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CompleteVisitModal({
  site,
  visit,
  defaultEngineer,
  onClose,
  onSubmit,
}: {
  site: AlarmSite;
  visit: ServiceVisit;
  defaultEngineer: string;
  onClose: () => void;
  onSubmit: (payload: {
    engineerName: string;
    completedDate: string;
    devicesTested: number;
    batteryVoltageOk: boolean;
    sounderDbOk: boolean;
    certificateRef: string;
    findingsSummary: string;
    defectsCount: number;
  }) => Promise<void>;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const autoCert = `CFA-${site.postcode.replace(/\s+/g, '')}-${today.slice(0, 4)}-${visit.id.slice(0, 4).toUpperCase()}`;

  const [engineerName, setEngineerName] = useState(
    visit.engineerName && visit.engineerName !== 'Awaiting Assignment'
      ? visit.engineerName
      : defaultEngineer,
  );
  const [completedDate, setCompletedDate] = useState(today);
  const [devicesTested, setDevicesTested] = useState(site.deviceCount);
  const [batteryVoltageOk, setBatteryVoltageOk] = useState(true);
  const [sounderDbOk, setSounderDbOk] = useState(true);
  const [defectsCount, setDefectsCount] = useState(0);
  const [certificateRef, setCertificateRef] = useState(autoCert);
  const [findingsSummary, setFindingsSummary] = useState(
    'Scheduled BS 5839-1 inspection completed. Devices tested with calibrated aerosol/heat source. Standby SLA batteries load-tested and panel fault log verified.',
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        engineerName,
        completedDate,
        devicesTested,
        batteryVoltageOk,
        sounderDbOk,
        certificateRef,
        findingsSummary,
        defectsCount,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Complete &amp; Certify BS 5839 Visit</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Advances next service due date automatically for {site.siteName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Engineer</label>
              <input
                type="text"
                required
                maxLength={100}
                value={engineerName}
                onChange={(e) => setEngineerName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Completion Date</label>
              <input
                type="date"
                required
                value={completedDate}
                onChange={(e) => setCompletedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Devices Tested</label>
              <input
                type="number"
                min={0}
                max={10000}
                value={devicesTested}
                onChange={(e) => setDevicesTested(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Defects Found</label>
              <input
                type="number"
                min={0}
                max={500}
                value={defectsCount}
                onChange={(e) => setDefectsCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Certificate Ref</label>
              <input
                type="text"
                required
                maxLength={64}
                value={certificateRef}
                onChange={(e) => setCertificateRef(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 py-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={batteryVoltageOk}
                onChange={(e) => setBatteryVoltageOk(e.target.checked)}
                className="accent-red-700 w-4 h-4"
              />
              <span>Standby Batteries Passed</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={sounderDbOk}
                onChange={(e) => setSounderDbOk(e.target.checked)}
                className="accent-red-700 w-4 h-4"
              />
              <span>Sounder Audibility Passed</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Engineer Findings &amp; Observations
            </label>
            <textarea
              rows={3}
              required
              maxLength={1000}
              value={findingsSummary}
              onChange={(e) => setFindingsSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Issuing Certificate...' : 'Complete & Issue Certificate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReportFaultModal({
  site,
  onClose,
  onSubmit,
}: {
  site: AlarmSite;
  onClose: () => void;
  onSubmit: (zoneOrDevice: string, severity: FaultSeverity, description: string) => Promise<void>;
}) {
  const [zoneOrDevice, setZoneOrDevice] = useState('');
  const [severity, setSeverity] = useState<FaultSeverity>('Minor Fault');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (zoneOrDevice.trim().length < 1 || description.trim().length < 4) return;
    setSaving(true);
    try {
      await onSubmit(zoneOrDevice, severity, description);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">Report Panel Fault or Issue</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-slate-600">
            Site: <strong className="text-slate-900">{site.siteName}</strong>
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Zone or Device</label>
            <input
              type="text"
              required
              maxLength={120}
              value={zoneOrDevice}
              onChange={(e) => setZoneOrDevice(e.target.value)}
              placeholder="e.g. Zone 3 · Ground Floor Lobby Sounder"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as FaultSeverity)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            >
              <option value="Advisory">Advisory</option>
              <option value="Minor Fault">Minor Fault</option>
              <option value="Urgent Fault">Urgent Fault</option>
              <option value="System Offline">System Offline</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Fault Indication / Description
            </label>
            <textarea
              rows={3}
              required
              minLength={4}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe any panel LCD message, buzzer tone, or false activation."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#E61E32] rounded-lg hover:bg-[#C81729] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Logging Fault...' : 'Log Fault'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CertificateModal({
  site,
  visit,
  onClose,
}: {
  site: AlarmSite;
  visit: ServiceVisit;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-8 my-8">
        <div className="flex items-start justify-between pb-5 border-b border-zinc-200">
          <div>
            <img
              src={CABOT_LOGO_URL}
              alt="CabotFire"
              className="h-9 w-auto object-contain -ml-1 mb-2"
            />
            <h3 className="text-xl font-bold text-zinc-900">
              BS 5839 Inspection &amp; Servicing Certificate
            </h3>
            <p className="font-mono text-xs text-zinc-500 mt-1 tabular-nums">
              Certificate Ref: {visit.certificateRef || visit.id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close certificate"
            className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 cursor-pointer print:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-slate-500">Premises</p>
            <p className="font-semibold text-slate-900 mt-0.5">{site.siteName}</p>
            <p className="text-slate-600">{site.addressLine}</p>
            <p className="font-mono text-slate-700">{site.postcode}</p>
          </div>
          <div>
            <p className="text-slate-500">Installation Details</p>
            <p className="font-semibold text-slate-900 mt-0.5">{site.panelManufacturer}</p>
            <p className="text-slate-600">
              {site.systemType} · Category {site.systemCategory}
            </p>
            <p className="font-mono text-slate-700 tabular-nums">
              {visit.devicesTested} devices tested · {site.zoneCount} zones
            </p>
          </div>
        </div>

        <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-3 gap-3 text-xs">
          <div>
            <p className="text-slate-500">Inspection Date</p>
            <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
              {formatUkDate(visit.completedDate || visit.scheduledDate)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Standby Batteries</p>
            <p className="font-semibold text-slate-900 mt-0.5">
              {visit.batteryVoltageOk ? 'Passed Load Test' : 'Action Required'}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Sounders &amp; Defects</p>
            <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
              {visit.sounderDbOk ? 'Audible OK' : 'Check dB'} · {visit.defectsCount} defects
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-xs font-semibold text-slate-700 mb-1">Engineer Summary</p>
          <p className="text-sm text-slate-700 leading-relaxed bg-white border border-slate-200 rounded-lg p-3.5">
            {visit.findingsSummary}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span>Certified by {visit.engineerName}</span>
          </div>
          <div className="flex items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Record</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
