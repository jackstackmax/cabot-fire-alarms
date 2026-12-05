import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  addMonthsToIsoDate,
  BLUEPRINT_LIMITS,
  clampInt,
  computeComplianceStatus,
  sanitizeStr,
} from './validation';
import type {
  AlarmSite,
  ComplianceStatus,
  ContractTier,
  FaultReport,
  FaultSeverity,
  FaultStatus,
  InquiryStatus,
  ServiceInquiry,
  ServiceVisit,
  SystemCategory,
  SystemType,
  UserPrivateContact,
  UserProfile,
  VisitStatus,
  VisitType,
} from '../types/portal';

const BOOTSTRAPPED_ADMIN_EMAIL = 'jackstackai@gmail.com';

export async function ensureUserAccount(user: User): Promise<{
  profile: UserProfile;
  contact: UserPrivateContact;
  isEngineer: boolean;
}> {
  const userPath = `users/${user.uid}`;
  const contactPath = `users/${user.uid}/private/contact`;
  const adminPath = `admins/${user.uid}`;

  let isEngineer =
    Boolean(user.emailVerified) &&
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

  if (!isEngineer) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) {
        isEngineer = true;
      }
    } catch {
      // Non-admin user cannot read missing/other admin docs; safe fallback to false
    }
  }

  let profile: UserProfile | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      profile = snap.data() as UserProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!profile) {
    const newProfile = {
      uid: user.uid,
      displayName: sanitizeStr(user.displayName || 'Portal User', BLUEPRINT_LIMITS.displayNameMax),
      companyName: sanitizeStr(isEngineer ? 'Cabot Fire Alarms Ltd' : 'Registered Client', BLUEPRINT_LIMITS.companyNameMax),
      role: isEngineer ? ('engineer' as const) : ('customer' as const),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', user.uid), newProfile);
      const created = await getDoc(doc(db, 'users', user.uid));
      profile = created.data() as UserProfile;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  }

  let contact: UserPrivateContact | null = null;
  try {
    const cSnap = await getDoc(doc(db, 'users', user.uid, 'private', 'contact'));
    if (cSnap.exists()) {
      contact = cSnap.data() as UserPrivateContact;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, contactPath);
  }

  if (!contact) {
    const newContact = {
      uid: user.uid,
      email: sanitizeStr(user.email || 'unknown@cabotfire.co.uk', BLUEPRINT_LIMITS.emailMax),
      phone: '',
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', user.uid, 'private', 'contact'), newContact);
      const created = await getDoc(doc(db, 'users', user.uid, 'private', 'contact'));
      contact = created.data() as UserPrivateContact;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, contactPath);
    }
  }

  if (profile.role === 'engineer') {
    isEngineer = true;
  }

  void adminPath;
  return { profile, contact, isEngineer };
}

export async function updateUserProfileDetails(
  uid: string,
  displayName: string,
  companyName: string,
  phone: string,
  email: string,
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const contactRef = doc(db, 'users', uid, 'private', 'contact');

  try {
    await updateDoc(userRef, {
      displayName: sanitizeStr(displayName, BLUEPRINT_LIMITS.displayNameMax),
      companyName: sanitizeStr(companyName, BLUEPRINT_LIMITS.companyNameMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }

  try {
    await updateDoc(contactRef, {
      email: sanitizeStr(email, BLUEPRINT_LIMITS.emailMax),
      phone: sanitizeStr(phone, BLUEPRINT_LIMITS.phoneMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/contact`);
  }
}

export async function fetchSites(uid: string, isEngineer: boolean): Promise<AlarmSite[]> {
  const path = 'sites';
  try {
    const q = isEngineer
      ? query(collection(db, path), orderBy('nextServiceDue', 'asc'), limit(50))
      : query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AlarmSite, 'id'>) }));
    return items.sort((a, b) => a.nextServiceDue.localeCompare(b.nextServiceDue));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface CreateSiteInput {
  ownerId: string;
  ownerCompany: string;
  siteName: string;
  addressLine: string;
  postcode: string;
  siteContactName: string;
  siteContactPhone: string;
  panelManufacturer: string;
  systemCategory: SystemCategory;
  systemType: SystemType;
  deviceCount: number;
  zoneCount: number;
  serviceFrequencyMonths: 3 | 6 | 12;
  lastServiceDate: string;
  contractTier: ContractTier;
}

export async function createAlarmSite(input: CreateSiteInput): Promise<string> {
  const siteRef = doc(collection(db, 'sites'));
  const nextServiceDue =
    input.lastServiceDate && input.lastServiceDate !== 'Pending'
      ? addMonthsToIsoDate(input.lastServiceDate, input.serviceFrequencyMonths)
      : addMonthsToIsoDate(new Date().toISOString().slice(0, 10), 1);

  const complianceStatus = computeComplianceStatus(nextServiceDue);

  const payload = {
    ownerId: input.ownerId,
    ownerCompany: sanitizeStr(input.ownerCompany, BLUEPRINT_LIMITS.companyNameMax),
    siteName: sanitizeStr(input.siteName, BLUEPRINT_LIMITS.siteNameMax),
    addressLine: sanitizeStr(input.addressLine, BLUEPRINT_LIMITS.addressLineMax),
    postcode: sanitizeStr(input.postcode.toUpperCase(), BLUEPRINT_LIMITS.postcodeMax),
    siteContactName: sanitizeStr(input.siteContactName, BLUEPRINT_LIMITS.displayNameMax),
    siteContactPhone: sanitizeStr(input.siteContactPhone, BLUEPRINT_LIMITS.phoneMax),
    panelManufacturer: sanitizeStr(input.panelManufacturer, BLUEPRINT_LIMITS.panelManufacturerMax),
    systemCategory: input.systemCategory,
    systemType: input.systemType,
    deviceCount: clampInt(input.deviceCount, 1, 10000),
    zoneCount: clampInt(input.zoneCount, 1, 512),
    serviceFrequencyMonths: input.serviceFrequencyMonths,
    lastServiceDate: sanitizeStr(input.lastServiceDate || 'Pending', BLUEPRINT_LIMITS.dateMax),
    nextServiceDue: sanitizeStr(nextServiceDue, BLUEPRINT_LIMITS.dateMax),
    complianceStatus,
    contractTier: input.contractTier,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(siteRef, payload);
    return siteRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `sites/${siteRef.id}`);
  }
}

export async function fetchSiteVisits(
  siteId: string,
  uid: string,
  isEngineer: boolean,
): Promise<ServiceVisit[]> {
  const path = `sites/${siteId}/visits`;
  try {
    const q = isEngineer
      ? query(collection(db, 'sites', siteId, 'visits'), orderBy('scheduledDate', 'desc'), limit(30))
      : query(
          collection(db, 'sites', siteId, 'visits'),
          where('ownerId', '==', uid),
          limit(30),
        );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceVisit, 'id'>) }));
    return rows.sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function bookServiceVisit(params: {
  siteId: string;
  ownerId: string;
  visitType: VisitType;
  scheduledDate: string;
  engineerName?: string;
}): Promise<string> {
  const visitRef = doc(collection(db, 'sites', params.siteId, 'visits'));
  const payload = {
    siteId: params.siteId,
    ownerId: params.ownerId,
    visitType: params.visitType,
    scheduledDate: sanitizeStr(params.scheduledDate, BLUEPRINT_LIMITS.dateMax),
    completedDate: '',
    engineerName: sanitizeStr(params.engineerName || 'Awaiting Assignment', BLUEPRINT_LIMITS.displayNameMax),
    status: 'Scheduled' as VisitStatus,
    devicesTested: 0,
    batteryVoltageOk: true,
    sounderDbOk: true,
    certificateRef: '',
    findingsSummary: '',
    defectsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(visitRef, payload);
    return visitRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `sites/${params.siteId}/visits/${visitRef.id}`);
  }
}

export async function updateVisitCustomerSchedule(params: {
  siteId: string;
  visitId: string;
  scheduledDate: string;
  status: 'Scheduled' | 'Cancelled';
}): Promise<void> {
  const path = `sites/${params.siteId}/visits/${params.visitId}`;
  try {
    await updateDoc(doc(db, 'sites', params.siteId, 'visits', params.visitId), {
      scheduledDate: sanitizeStr(params.scheduledDate, BLUEPRINT_LIMITS.dateMax),
      status: params.status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function completeVisitAsEngineer(params: {
  site: AlarmSite;
  visitId: string;
  engineerName: string;
  completedDate: string;
  devicesTested: number;
  batteryVoltageOk: boolean;
  sounderDbOk: boolean;
  certificateRef: string;
  findingsSummary: string;
  defectsCount: number;
}): Promise<void> {
  const batch = writeBatch(db);
  const visitRef = doc(db, 'sites', params.site.id, 'visits', params.visitId);
  const siteRef = doc(db, 'sites', params.site.id);

  const nextDue = addMonthsToIsoDate(params.completedDate, params.site.serviceFrequencyMonths);
  const newCompliance: ComplianceStatus =
    params.defectsCount > 0 || !params.batteryVoltageOk || !params.sounderDbOk
      ? 'Remedial Required'
      : computeComplianceStatus(nextDue);

  batch.update(visitRef, {
    engineerName: sanitizeStr(params.engineerName, BLUEPRINT_LIMITS.displayNameMax),
    completedDate: sanitizeStr(params.completedDate, BLUEPRINT_LIMITS.dateMax),
    status: 'Completed' as VisitStatus,
    devicesTested: clampInt(params.devicesTested, 0, 10000),
    batteryVoltageOk: Boolean(params.batteryVoltageOk),
    sounderDbOk: Boolean(params.sounderDbOk),
    certificateRef: sanitizeStr(params.certificateRef, BLUEPRINT_LIMITS.certificateRefMax),
    findingsSummary: sanitizeStr(params.findingsSummary, BLUEPRINT_LIMITS.findingsSummaryMax),
    defectsCount: clampInt(params.defectsCount, 0, 500),
    updatedAt: serverTimestamp(),
  });

  batch.update(siteRef, {
    lastServiceDate: sanitizeStr(params.completedDate, BLUEPRINT_LIMITS.dateMax),
    nextServiceDue: sanitizeStr(nextDue, BLUEPRINT_LIMITS.dateMax),
    complianceStatus: newCompliance,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sites/${params.site.id}/visits/${params.visitId}`);
  }
}

export async function updateVisitStatusAsEngineer(params: {
  siteId: string;
  visitId: string;
  status: VisitStatus;
  engineerName: string;
}): Promise<void> {
  const path = `sites/${params.siteId}/visits/${params.visitId}`;
  try {
    await updateDoc(doc(db, 'sites', params.siteId, 'visits', params.visitId), {
      status: params.status,
      engineerName: sanitizeStr(params.engineerName, BLUEPRINT_LIMITS.displayNameMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchSiteFaults(
  siteId: string,
  uid: string,
  isEngineer: boolean,
): Promise<FaultReport[]> {
  const path = `sites/${siteId}/faults`;
  try {
    const q = isEngineer
      ? query(collection(db, 'sites', siteId, 'faults'), orderBy('createdAt', 'desc'), limit(30))
      : query(
          collection(db, 'sites', siteId, 'faults'),
          where('ownerId', '==', uid),
          limit(30),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FaultReport, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function logFaultReport(params: {
  siteId: string;
  ownerId: string;
  reportedByUid: string;
  zoneOrDevice: string;
  severity: FaultSeverity;
  description: string;
}): Promise<string> {
  const faultRef = doc(collection(db, 'sites', params.siteId, 'faults'));
  try {
    await setDoc(faultRef, {
      siteId: params.siteId,
      ownerId: params.ownerId,
      reportedByUid: params.reportedByUid,
      zoneOrDevice: sanitizeStr(params.zoneOrDevice, BLUEPRINT_LIMITS.zoneOrDeviceMax),
      severity: params.severity,
      description: sanitizeStr(params.description, BLUEPRINT_LIMITS.faultDescriptionMax),
      status: 'Open' as FaultStatus,
      engineerNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return faultRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `sites/${params.siteId}/faults/${faultRef.id}`);
  }
}

export async function updateFaultAsEngineer(params: {
  siteId: string;
  faultId: string;
  status: FaultStatus;
  engineerNotes: string;
}): Promise<void> {
  const path = `sites/${params.siteId}/faults/${params.faultId}`;
  try {
    await updateDoc(doc(db, 'sites', params.siteId, 'faults', params.faultId), {
      status: params.status,
      engineerNotes: sanitizeStr(params.engineerNotes, BLUEPRINT_LIMITS.engineerNotesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitServiceInquiry(params: {
  requesterUid: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  postcode: string;
  systemType: string;
  deviceEstimate: string;
  notes: string;
}): Promise<string> {
  const ref = doc(collection(db, 'serviceInquiries'));
  try {
    await setDoc(ref, {
      requesterUid: params.requesterUid,
      companyName: sanitizeStr(params.companyName, BLUEPRINT_LIMITS.companyNameMax),
      contactName: sanitizeStr(params.contactName, BLUEPRINT_LIMITS.displayNameMax),
      email: sanitizeStr(params.email, BLUEPRINT_LIMITS.emailMax),
      phone: sanitizeStr(params.phone, BLUEPRINT_LIMITS.phoneMax),
      postcode: sanitizeStr(params.postcode.toUpperCase(), BLUEPRINT_LIMITS.postcodeMax),
      systemType: sanitizeStr(params.systemType, BLUEPRINT_LIMITS.systemTypeMax),
      deviceEstimate: sanitizeStr(params.deviceEstimate, BLUEPRINT_LIMITS.deviceEstimateMax),
      notes: sanitizeStr(params.notes, BLUEPRINT_LIMITS.inquiryNotesMax),
      status: 'New' as InquiryStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `serviceInquiries/${ref.id}`);
  }
}

export async function fetchServiceInquiries(uid: string, isEngineer: boolean): Promise<ServiceInquiry[]> {
  const path = 'serviceInquiries';
  try {
    const q = isEngineer
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(40))
      : query(collection(db, path), where('requesterUid', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceInquiry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateInquiryStatusAsEngineer(
  inquiryId: string,
  status: InquiryStatus,
): Promise<void> {
  const path = `serviceInquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'serviceInquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Explicit user-triggered sample seeding (<= 10 documents total) for instant evaluation
 * of Bristol commercial fire alarm schedules without waiting for manual data entry.
 */
export async function seedSampleBristolPortfolio(user: User, companyName: string): Promise<void> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString().slice(0, 10);

  const site1Ref = doc(collection(db, 'sites'));
  const site2Ref = doc(collection(db, 'sites'));
  const site3Ref = doc(collection(db, 'sites'));

  const sixMonthsAgo = addMonthsToIsoDate(nowIso, -6);
  const fourMonthsAgo = addMonthsToIsoDate(nowIso, -4);
  const sevenMonthsAgo = addMonthsToIsoDate(nowIso, -7);

  const site1Next = addMonthsToIsoDate(fourMonthsAgo, 6);
  const site2Next = addMonthsToIsoDate(nowIso, 0); // Due soon / today
  const site3Next = addMonthsToIsoDate(sevenMonthsAgo, 6); // Overdue

  batch.set(site1Ref, {
    ownerId: user.uid,
    ownerCompany: sanitizeStr(companyName || 'Harbourside Estates Ltd', BLUEPRINT_LIMITS.companyNameMax),
    siteName: 'Quayside Commercial Chambers',
    addressLine: '14 Prince Street, Harbourside, Bristol',
    postcode: 'BS1 4PH',
    siteContactName: sanitizeStr(user.displayName || 'Facilities Lead', BLUEPRINT_LIMITS.displayNameMax),
    siteContactPhone: '0117 496 0214',
    panelManufacturer: 'Kentec Syncro AS (2-Loop)',
    systemCategory: 'L2',
    systemType: 'Addressable',
    deviceCount: 84,
    zoneCount: 12,
    serviceFrequencyMonths: 6,
    lastServiceDate: fourMonthsAgo,
    nextServiceDue: site1Next,
    complianceStatus: 'Compliant',
    contractTier: 'Comprehensive 24/7',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(site2Ref, {
    ownerId: user.uid,
    ownerCompany: sanitizeStr(companyName || 'Harbourside Estates Ltd', BLUEPRINT_LIMITS.companyNameMax),
    siteName: 'Clifton Down Medical Practice',
    addressLine: '28 Whiteladies Road, Clifton, Bristol',
    postcode: 'BS8 2NH',
    siteContactName: 'Sarah Jenkins',
    siteContactPhone: '0117 496 0845',
    panelManufacturer: 'Advanced MxPro 5',
    systemCategory: 'L1',
    systemType: 'Addressable',
    deviceCount: 112,
    zoneCount: 16,
    serviceFrequencyMonths: 6,
    lastServiceDate: sixMonthsAgo,
    nextServiceDue: addMonthsToIsoDate(nowIso, 0),
    complianceStatus: 'Due Soon',
    contractTier: 'Comprehensive 24/7',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(site3Ref, {
    ownerId: user.uid,
    ownerCompany: sanitizeStr(companyName || 'Harbourside Estates Ltd', BLUEPRINT_LIMITS.companyNameMax),
    siteName: 'Stokes Croft Printworks',
    addressLine: '72 Stokes Croft, Bristol',
    postcode: 'BS1 3QY',
    siteContactName: 'Marcus Vance',
    siteContactPhone: '0117 496 0392',
    panelManufacturer: 'C-TEC CFP 8-Zone',
    systemCategory: 'L3',
    systemType: 'Conventional',
    deviceCount: 38,
    zoneCount: 8,
    serviceFrequencyMonths: 6,
    lastServiceDate: sevenMonthsAgo,
    nextServiceDue: site3Next,
    complianceStatus: 'Overdue',
    contractTier: 'Standard 6-Monthly',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 2 visits + 1 fault = 6 total docs in batch
  const visit1Ref = doc(collection(db, 'sites', site1Ref.id, 'visits'));
  batch.set(visit1Ref, {
    siteId: site1Ref.id,
    ownerId: user.uid,
    visitType: 'Routine 6-Monthly',
    scheduledDate: fourMonthsAgo,
    completedDate: fourMonthsAgo,
    engineerName: 'Callum Reid (BAFE SP203-1)',
    status: 'Completed',
    devicesTested: 84,
    batteryVoltageOk: true,
    sounderDbOk: true,
    certificateRef: 'CFA-BS1-2026-0412',
    findingsSummary:
      '100% loop devices smoke and heat tested per BS 5839-1:2017. Standby 24V SLA batteries load-tested at 27.2V float. Cause & effect matrix verified.',
    defectsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const visit2Ref = doc(collection(db, 'sites', site2Ref.id, 'visits'));
  batch.set(visit2Ref, {
    siteId: site2Ref.id,
    ownerId: user.uid,
    visitType: 'Routine 6-Monthly',
    scheduledDate: addMonthsToIsoDate(nowIso, 0),
    completedDate: '',
    engineerName: 'Callum Reid (BAFE SP203-1)',
    status: 'Confirmed',
    devicesTested: 0,
    batteryVoltageOk: true,
    sounderDbOk: true,
    certificateRef: '',
    findingsSummary: '',
    defectsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const fault1Ref = doc(collection(db, 'sites', site3Ref.id, 'faults'));
  batch.set(fault1Ref, {
    siteId: site3Ref.id,
    ownerId: user.uid,
    reportedByUid: user.uid,
    zoneOrDevice: 'Zone 4 · Loading Bay Optical Head',
    severity: 'Minor Fault',
    description: 'Intermittent amber fault LED on Zone 4 following roof loading door maintenance.',
    status: 'Open',
    engineerNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sites/seed_batch');
  }
}
