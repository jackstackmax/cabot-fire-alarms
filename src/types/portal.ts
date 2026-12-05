import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'customer' | 'engineer';

export type SystemCategory =
  | 'L1'
  | 'L2'
  | 'L3'
  | 'L4'
  | 'L5'
  | 'M'
  | 'P1'
  | 'P2'
  | 'BS 5839-6 Grade A'
  | 'BS 5839-6 Grade D';

export type SystemType = 'Addressable' | 'Conventional' | 'Two-Wire' | 'Wireless Hybrid';

export type ComplianceStatus = 'Compliant' | 'Due Soon' | 'Overdue' | 'Remedial Required';

export type ContractTier = 'Standard 6-Monthly' | 'Comprehensive 24/7' | 'Quarterly High-Risk';

export type VisitType =
  | 'Routine 6-Monthly'
  | 'Quarterly Inspection'
  | 'Commissioning'
  | 'Emergency Callout'
  | 'Remedial Works';

export type VisitStatus = 'Scheduled' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled';

export type FaultSeverity = 'Advisory' | 'Minor Fault' | 'Urgent Fault' | 'System Offline';

export type FaultStatus = 'Open' | 'Engineer Assigned' | 'Resolved';

export type InquiryStatus = 'New' | 'Survey Booked' | 'Quoted' | 'Converted';

export interface UserProfile {
  uid: string;
  displayName: string;
  companyName: string;
  role: UserRole;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivateContact {
  uid: string;
  email: string;
  phone: string;
  updatedAt?: Timestamp;
}

export interface AlarmSite {
  id: string;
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
  nextServiceDue: string;
  complianceStatus: ComplianceStatus;
  contractTier: ContractTier;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServiceVisit {
  id: string;
  siteId: string;
  ownerId: string;
  visitType: VisitType;
  scheduledDate: string;
  completedDate: string;
  engineerName: string;
  status: VisitStatus;
  devicesTested: number;
  batteryVoltageOk: boolean;
  sounderDbOk: boolean;
  certificateRef: string;
  findingsSummary: string;
  defectsCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FaultReport {
  id: string;
  siteId: string;
  ownerId: string;
  reportedByUid: string;
  zoneOrDevice: string;
  severity: FaultSeverity;
  description: string;
  status: FaultStatus;
  engineerNotes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServiceInquiry {
  id: string;
  requesterUid: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  postcode: string;
  systemType: string;
  deviceEstimate: string;
  notes: string;
  status: InquiryStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
