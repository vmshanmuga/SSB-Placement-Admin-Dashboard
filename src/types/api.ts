// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
}

export interface TestConnectionResponse {
  success: boolean;
  message: string;
  timestamp: string;
  version: string;
}

export interface SnapshotData {
  overview: OverviewStats;
  statusDistribution: StatusDistribution;
  conversionFunnel: ConversionFunnel;
  students: Student[];
  companies: Company[];
  filters: FilterOptions;
  totalRecords: number;
  filteredRecords: number;
  lastSync: string;
}

export interface OverviewStats {
  totalStudents: number;
  totalCompanies: number;
  activeCompanies: number;
  totalApplications: number;
  totalOffers: number;
  averageCTC: number;
}

export interface StatusDistribution {
  APPLIED: number;
  IN_PROGRESS: number;
  OFFERED: number;
  REJECTED: number;
  ON_HOLD: number;
  UNKNOWN: number;
}

export interface ConversionFunnel {
  applied: number;
  screening: number;
  interviews: number;
  offers: number;
}

export interface FilterOptions {
  type: string;
  search: string;
}

export interface Student {
  email: string;
  fullName: string;
  rollNo: string;
  batch: string;
  totalApplications: number;
  interviews: number;
  offers: number;
  status: string;
  applications: Application[];
}

export interface Company {
  companyName: string;
  role: string;
  type: string;
  companyType: string;
  averageCTC: number;
  totalApplications: number;
  offers: number;
  conversionRate: number;
  isActive: boolean;
  deadline: string;
  applications: Application[];
}

export interface Application {
  [key: string]: any;
  'Student Email': string;
  'Full Name': string;
  'Roll No': string;
  'Company Name': string;
  'Role': string;
  'Status': string;
  statusCategory: string;
  processedCTC: number;
  offeredCTC: number;
}