import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Users,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  RefreshCw,
  Download,
  Eye,
  Calendar,
  Briefcase,
  FileText,
  Target,
  Award,
  BarChart3,
  Mail,
  Phone,
  MapPin,
  AlertTriangle,
  X
} from 'lucide-react';
import placementService from '@/services/placementService';

// Types
interface CompanyRole {
  id: string;
  company: string;
  role: string;
  roleTag: string;
  type: 'Internship' | 'Full-time';
  source: string;
  initialCTC?: string;
  startDateTime: string;
  endDateTime: string;
  openClose: 'Open' | 'Close';
  status: string;
  totalApplications: number;
  onTimeSubmissions: number;
  assignmentRequired: boolean;
  roundsInfo: string;

  // Pipeline stages
  appliedCount: number;
  screeningCount: number;
  round1Count: number;
  round2Count: number;
  round3Count: number;
  round4Count: number;
  round5Count: number;
  round6Count: number;
  offeredCount: number;
  acceptedCount: number;
  rejectedCount: number;

  // CTC details
  offeredCTCRange: string;
  avgOfferedCTC?: string;

  // Links & details
  jobDetails: string;
  responsesSheet?: string;
  offerLetters: string[];

  // Feedback
  studentFeedback: Array<{
    studentName: string;
    feedback: string;
    status: string;
  }>;
  teamFeedback: string;
  teamComments: string[];

  // Applicants
  applicants: CompanyApplicant[];

  // Calculated fields
  conversionRate: number;
  currentStage: string;
  daysRemaining?: number;
  urgency: 'urgent' | 'soon' | 'normal' | 'closed';

  // Role preference tracking
  eligibleStudents: Array<{
    studentName: string;
    email: string;
    rollNumber: string;
    batch: string;
    preferredRole: string;
    roleValue: string;
  }>;
  appliedStudents: Array<{
    studentName: string;
    email: string;
    rollNumber: string;
    batch: string;
    preferredRole: string;
    roleValue: string;
  }>;
  shouldHaveApplied: Array<{
    studentName: string;
    email: string;
    rollNumber: string;
    batch: string;
    preferredRole: string;
    roleValue: string;
    totalApplied?: number;
    totalAvailable?: number;
    applicationRate?: number;
  }>;
}

interface CompanyApplicant {
  studentEmail: string;
  fullName: string;
  rollNo: string;
  batch: string;
  appliedDate: string;
  onTime: boolean;
  currentStage: string;
  status: string;
  offeredCTC?: string;
  acceptedStatus?: string;
  offerLetter?: string;
  resume?: string;
  feedback?: string;
}

type DataType = 'all' | 'internship' | 'full-time';
type SortField = 'company' | 'applications' | 'conversion' | 'offers' | 'deadline';

export default function CompaniesTab() {
  const [activeTab, setActiveTab] = useState<DataType>('all');
  const [companiesData, setCompaniesData] = useState<Record<DataType, CompanyRole[]>>({
    'all': [],
    'internship': [],
    'full-time': []
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCompany, setSelectedCompany] = useState<CompanyRole | null>(null);
  const [modalTab, setModalTab] = useState<'overview' | 'pipeline' | 'students'>('overview');
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [rolePreferenceCutoffDate, setRolePreferenceCutoffDate] = useState<string>('');

  // Filters
  const [filters, setFilters] = useState({
    type: 'all',
    category: 'all',
    status: 'all',
    source: 'all',
    ctc: 'all'
  });

  // Sorting
  const [sortField, setSortField] = useState<SortField>('deadline');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc'); // desc = latest first

  // Fetch data
  useEffect(() => {
    fetchAllCompaniesData();
  }, []);

  const fetchAllCompaniesData = async () => {
    setLoading(true);
    try {
      const [allData, internshipData, fullTimeData, studentData] = await Promise.all([
        placementService.getFilteredData({ dataType: 'all' }),
        placementService.getFilteredData({ dataType: 'internship' }),
        placementService.getFilteredData({ dataType: 'full-time' }),
        placementService.getStudentStatusDistribution('all')
      ]);

      // Extract student preferences from the data
      const students = (studentData?.students || allData || []).map((record: any) => ({
        email: record.studentEmail || record['Student Email'] || record.email,
        fullName: record.fullName || record['Full Name'] || record.name || '',
        rollNo: record.rollNo || record['Roll No'] || '',
        batch: record.batch || record.Batch || '',
        rolePreferred1: record.rolePreferred1 || record['Role Preferred 1'] || '',
        rolePreferred2: record.rolePreferred2 || record['Role Preferred 2'] || ''
      }));

      // Get the cutoff date from backend
      const cutoffDate = studentData?.rolePreferenceCutoffDate || '';

      setAllStudents(students);
      setRolePreferenceCutoffDate(cutoffDate);

      setCompaniesData({
        'all': processCompanyData(allData, students, cutoffDate),
        'internship': processCompanyData(internshipData, students, cutoffDate),
        'full-time': processCompanyData(fullTimeData, students, cutoffDate)
      });
    } catch (error) {
      console.error('Error fetching companies data:', error);
    } finally {
      setLoading(false);
    }
  };

  const processCompanyData = (data: any[], studentData: any[] = [], cutoffDate: string = ''): CompanyRole[] => {
    // Group by company-role combination
    const companyRoleMap = new Map<string, any>();

    data.forEach(record => {
      const company = record.company || 'Unknown Company';
      const role = record.role || 'Unknown Role';
      const key = `${company}|||${role}`;

      if (!companyRoleMap.has(key)) {
        companyRoleMap.set(key, {
          records: [],
          applicants: new Map<string, any>()
        });
      }

      const entry = companyRoleMap.get(key)!;
      entry.records.push(record);

      // Track unique applicants
      if (record.studentEmail || record.email) {
        const email = (record.studentEmail || record.email).toLowerCase();
        if (!entry.applicants.has(email)) {
          entry.applicants.set(email, []);
        }
        entry.applicants.get(email)!.push(record);
      }
    });

    // Convert to CompanyRole objects
    const companies: CompanyRole[] = [];

    companyRoleMap.forEach((value, key) => {
      const [company, role] = key.split('|||');
      const records = value.records;
      const firstRecord = records[0];
      const raw = firstRecord._rawRecord || firstRecord;

      // Calculate pipeline stages
      const screeningStatusCounts = {
        applied: 0,
        screening: 0,
        round1: 0,
        round2: 0,
        round3: 0,
        round4: 0,
        round5: 0,
        round6: 0,
        offered: 0,
        accepted: 0,
        rejected: 0
      };

      value.applicants.forEach((applicantRecords: any[]) => {
        const latestRecord = applicantRecords[applicantRecords.length - 1];
        const screeningStatus = (latestRecord.screeningStatus || latestRecord['Screening Status'] || '').toLowerCase();
        const status = (latestRecord.status || latestRecord.Status || '').toLowerCase();

        screeningStatusCounts.applied++;

        if (screeningStatus.includes('screening') || screeningStatus.includes('open')) {
          screeningStatusCounts.screening++;
        }

        if (/round\s*1|r1/i.test(screeningStatus)) screeningStatusCounts.round1++;
        if (/round\s*2|r2/i.test(screeningStatus)) screeningStatusCounts.round2++;
        if (/round\s*3|r3/i.test(screeningStatus)) screeningStatusCounts.round3++;
        if (/round\s*4|r4/i.test(screeningStatus)) screeningStatusCounts.round4++;
        if (/round\s*5|r5/i.test(screeningStatus)) screeningStatusCounts.round5++;
        if (/round\s*6|r6/i.test(screeningStatus)) screeningStatusCounts.round6++;

        if (status.includes('offer') || status.includes('selected')) {
          screeningStatusCounts.offered++;
        }

        const acceptedStatus = (latestRecord['Accepted Status'] || latestRecord.acceptedStatus || '').toLowerCase();
        if (acceptedStatus === 'yes' || acceptedStatus === 'accepted') {
          screeningStatusCounts.accepted++;
        }

        if (status.includes('reject') || status.includes('not selected')) {
          screeningStatusCounts.rejected++;
        }
      });

      // Calculate dates and urgency
      const endDateTime = raw.EndDateTime || raw.endDateTime || '';
      const daysRemaining = calculateDaysRemaining(endDateTime);
      const openClose = (raw['Open/Close'] || raw.openClose || 'Open') as 'Open' | 'Close';

      let urgency: 'urgent' | 'soon' | 'normal' | 'closed' = 'normal';
      if (openClose === 'Close') {
        urgency = 'closed';
      } else if (daysRemaining !== undefined) {
        if (daysRemaining < 2) urgency = 'urgent';
        else if (daysRemaining < 7) urgency = 'soon';
      }

      // Calculate conversion rate
      const conversionRate = screeningStatusCounts.applied > 0
        ? (screeningStatusCounts.offered / screeningStatusCounts.applied) * 100
        : 0;

      // Determine current stage
      let currentStage = 'Applied';
      if (screeningStatusCounts.round6 > 0) currentStage = `${screeningStatusCounts.round6} in Round 6`;
      else if (screeningStatusCounts.round5 > 0) currentStage = `${screeningStatusCounts.round5} in Round 5`;
      else if (screeningStatusCounts.round4 > 0) currentStage = `${screeningStatusCounts.round4} in Round 4`;
      else if (screeningStatusCounts.round3 > 0) currentStage = `${screeningStatusCounts.round3} in Round 3`;
      else if (screeningStatusCounts.round2 > 0) currentStage = `${screeningStatusCounts.round2} in Round 2`;
      else if (screeningStatusCounts.round1 > 0) currentStage = `${screeningStatusCounts.round1} in Round 1`;
      else if (screeningStatusCounts.screening > 0) currentStage = `${screeningStatusCounts.screening} Screening`;

      if (screeningStatusCounts.offered > 0) {
        currentStage += `, ${screeningStatusCounts.offered} Offered`;
      }

      // Build applicants list
      const applicants: CompanyApplicant[] = [];
      value.applicants.forEach((applicantRecords: any[], email: string) => {
        const latestRecord = applicantRecords[applicantRecords.length - 1];
        const rawApp = latestRecord._rawRecord || latestRecord;

        applicants.push({
          studentEmail: email,
          fullName: rawApp['Full Name'] || rawApp.fullName || rawApp.name || 'Unknown',
          rollNo: rawApp['Roll No'] || rawApp.rollNo || rawApp.rollNumber || '',
          batch: latestRecord.batch || rawApp.Batch || '',
          appliedDate: latestRecord.appliedDate || rawApp['Applied.Timestamp'] || '',
          onTime: (rawApp['Submitted on Time'] || rawApp.submittedOnTime || '').toLowerCase() === 'yes',
          currentStage: latestRecord.screeningStatus || rawApp['Screening Status'] || 'Applied',
          status: latestRecord.status || rawApp.Status || '',
          offeredCTC: rawApp['Offered CTC'] || rawApp.offeredCTC || latestRecord.ctc,
          acceptedStatus: rawApp['Accepted Status'] || rawApp.acceptedStatus,
          offerLetter: rawApp['Offer Letter Link'] || rawApp.offerLetter,
          resume: rawApp['Resume + CL'] || rawApp.resume,
          feedback: rawApp['Feedback from Student'] || rawApp.studentFeedback
        });
      });

      // Calculate CTC range
      const offeredCTCs = applicants
        .filter(a => a.offeredCTC)
        .map(a => parseFloat(a.offeredCTC!.replace(/[^\d.]/g, '')))
        .filter(n => !isNaN(n));

      let offeredCTCRange = 'Not offered yet';
      let avgOfferedCTC: string | undefined;

      if (offeredCTCs.length > 0) {
        const min = Math.min(...offeredCTCs);
        const max = Math.max(...offeredCTCs);
        const avg = offeredCTCs.reduce((a, b) => a + b, 0) / offeredCTCs.length;
        offeredCTCRange = min === max ? `₹${min}L` : `₹${min}L-₹${max}L`;
        avgOfferedCTC = `₹${avg.toFixed(1)}L`;
      }

      // Collect feedback
      const studentFeedback: any[] = [];
      applicants.forEach(app => {
        if (app.feedback) {
          studentFeedback.push({
            studentName: app.fullName,
            feedback: app.feedback,
            status: app.status
          });
        }
      });

      companies.push({
        id: key,
        company,
        role,
        roleTag: raw['Role Tag'] || raw.roleTag || '',
        type: (raw.Type || raw.type || 'Full-time') as any,
        source: raw.Source || raw.source || '',
        initialCTC: raw['Initial CTC'] || raw.initialCTC,
        startDateTime: raw.StartDateTime || raw.startDateTime || '',
        endDateTime,
        openClose,
        status: raw.Status || raw.status || '',
        totalApplications: screeningStatusCounts.applied,
        onTimeSubmissions: applicants.filter(a => a.onTime).length,
        assignmentRequired: (raw['Assignment?'] || raw.assignment || '').toLowerCase() === 'yes',
        roundsInfo: raw['Rounds Info'] || raw.roundsInfo || '',
        appliedCount: screeningStatusCounts.applied,
        screeningCount: screeningStatusCounts.screening,
        round1Count: screeningStatusCounts.round1,
        round2Count: screeningStatusCounts.round2,
        round3Count: screeningStatusCounts.round3,
        round4Count: screeningStatusCounts.round4,
        round5Count: screeningStatusCounts.round5,
        round6Count: screeningStatusCounts.round6,
        offeredCount: screeningStatusCounts.offered,
        acceptedCount: screeningStatusCounts.accepted,
        rejectedCount: screeningStatusCounts.rejected,
        offeredCTCRange,
        avgOfferedCTC,
        jobDetails: raw['Job Details'] || raw.jobDetails || '',
        responsesSheet: raw['Responses Sheet Link'] || raw.responsesSheet,
        offerLetters: applicants.filter(a => a.offerLetter).map(a => a.offerLetter!),
        studentFeedback,
        teamFeedback: raw['Feedback from Placement Team / Company'] || raw.teamFeedback || '',
        teamComments: [
          raw['Shan Comment'],
          raw['Adhiraj Comment'],
          raw['Saurabh Comment'],
          raw['Vidit Comment'],
          raw['Sunil Comment']
        ].filter(Boolean),
        applicants,
        applicantsMap: value.applicants, // Store the Map for missed opportunities calculation
        conversionRate,
        currentStage,
        daysRemaining,
        urgency,
        eligibleStudents: [],
        appliedStudents: [],
        shouldHaveApplied: []
      });
    });

    // Second pass: Calculate missed opportunities now that we have all companies
    companies.forEach(company => {
      const opportunityResult = findMissedOpportunities(
        company.roleTag,
        (company as any).applicantsMap || new Map(),
        studentData,
        company.startDateTime,
        cutoffDate,
        data // Pass raw data for calculating total available
      );

      company.eligibleStudents = opportunityResult.eligible;
      company.appliedStudents = opportunityResult.applied;
      company.shouldHaveApplied = opportunityResult.missed;
    });

    return companies;
  };

  const calculateDaysRemaining = (endDateTime: string): number | undefined => {
    if (!endDateTime) return undefined;
    try {
      const end = new Date(endDateTime);
      const now = new Date();
      const diff = end.getTime() - now.getTime();
      return Math.ceil(diff / (1000 * 60 * 60 * 24));
    } catch {
      return undefined;
    }
  };

  const parseDateDDMMYYYY = (dateStr: string): Date | null => {
    if (!dateStr) return null;
    try {
      // Format: DD/MM/YYYY HH:MM:SS IST
      const cleanStr = dateStr.replace(' IST', '').trim();
      const [datePart, timePart] = cleanStr.split(' ');
      const [day, month, year] = datePart.split('/').map(Number);

      if (timePart) {
        const [hours, minutes, seconds] = timePart.split(':').map(Number);
        return new Date(year, month - 1, day, hours, minutes, seconds);
      }

      return new Date(year, month - 1, day);
    } catch {
      return null;
    }
  };

  const findMissedOpportunities = (
    roleTag: string,
    applicants: Map<string, any>,
    allStudentData: any[],
    startDateTime: string,
    cutoffDate: string,
    allCompaniesData: any[] = []
  ): {
    eligible: any[],
    applied: any[],
    missed: any[]
  } => {
    // Find ALL students whose Role Preferred 1 or 2 matches the Role Tag
    // Only include students who added preferences on/after the cutoff date
    // Only include if company StartDateTime is on/after the cutoff date

    if (!roleTag || !allStudentData || allStudentData.length === 0) {
      return { eligible: [], applied: [], missed: [] };
    }

    const appliedEmails = new Set(Array.from(applicants.keys()).map(email => email.toLowerCase()));
    const eligible: any[] = [];
    const applied: any[] = [];
    const missed: any[] = [];

    // Parse cutoff date and start date for comparison
    const cutoff = cutoffDate ? parseDateDDMMYYYY(cutoffDate) : null;
    const startDate = startDateTime ? parseDateDDMMYYYY(startDateTime) : null;

    // Only track if company started on/after cutoff date
    if (!cutoff || !startDate || startDate < cutoff) {
      return { eligible: [], applied: [], missed: [] };
    }

    // Calculate total available companies with this role tag (after cutoff date)
    // Group raw data by company-role to get unique opportunities
    const uniqueOpportunities = new Map<string, any>();
    allCompaniesData.forEach(record => {
      // Extract from _rawRecord if available
      const raw = record._rawRecord || record;

      const companyName = record.company || raw['Company Name'] || record.companyName || '';
      const roleName = record.role || raw.Role || record.roleName || '';
      const companyRoleTag = (record.roleTag || raw['Role Tag'] || record.role_tag || '').trim();
      const companyStartDate = record.startDateTime || raw.StartDateTime || record.start_date_time || '';

      const key = `${companyName}|||${roleName}`;
      if (!uniqueOpportunities.has(key) && companyRoleTag === roleTag) {
        uniqueOpportunities.set(key, {
          roleTag: companyRoleTag,
          startDateTime: companyStartDate,
          applicants: []
        });
      }

      // Add this student to applicants list for this opportunity
      if (uniqueOpportunities.has(key)) {
        const studentEmail = (record.email || record.studentEmail || raw['Student Email'] || '').toLowerCase();
        if (studentEmail && !uniqueOpportunities.get(key).applicants.includes(studentEmail)) {
          uniqueOpportunities.get(key).applicants.push(studentEmail);
        }
      }
    });

    console.log('Debug - Role Tag:', roleTag);
    console.log('Debug - Total raw records:', allCompaniesData.length);
    console.log('Debug - Sample raw record:', allCompaniesData[0]);
    console.log('Debug - Sample _rawRecord:', allCompaniesData[0]?._rawRecord);
    console.log('Debug - Unique opportunities:', uniqueOpportunities.size);

    // Filter opportunities by cutoff date
    const totalAvailableWithRoleTag = Array.from(uniqueOpportunities.values()).filter(opp => {
      const oppStartDate = opp.startDateTime ? parseDateDDMMYYYY(opp.startDateTime) : null;
      return oppStartDate && cutoff && oppStartDate >= cutoff;
    }).length;

    allStudentData.forEach(student => {
      const email = (student.email || student.studentEmail || '').toLowerCase();
      const rolePreferred1 = (student.rolePreferred1 || student['Role Preferred 1'] || '').trim();
      const rolePreferred2 = (student.rolePreferred2 || student['Role Preferred 2'] || '').trim();

      // Check if student's preferred role matches this company's role tag
      const hasMatchingPreference =
        rolePreferred1 === roleTag ||
        rolePreferred2 === roleTag;

      if (!hasMatchingPreference) return;

      // Calculate how many companies with this role tag the student applied to
      const appliedToRoleTagCount = Array.from(uniqueOpportunities.values()).filter(opp => {
        const oppStartDate = opp.startDateTime ? parseDateDDMMYYYY(opp.startDateTime) : null;
        const hasApplied = opp.applicants.includes(email);
        return oppStartDate && cutoff && oppStartDate >= cutoff && hasApplied;
      }).length;

      const applicationRate = totalAvailableWithRoleTag > 0
        ? (appliedToRoleTagCount / totalAvailableWithRoleTag) * 100
        : 0;

      const studentInfo = {
        studentName: student.fullName || student['Full Name'] || student.name || 'Unknown',
        email: email,
        rollNumber: student.rollNo || student['Roll No'] || '',
        batch: student.batch || student.Batch || '',
        preferredRole: rolePreferred1 === roleTag ? 'Role 1' : 'Role 2',
        roleValue: rolePreferred1 === roleTag ? rolePreferred1 : rolePreferred2,
        totalApplied: appliedToRoleTagCount,
        totalAvailable: totalAvailableWithRoleTag,
        applicationRate: applicationRate
      };

      console.log(`Student ${studentInfo.studentName}: Applied ${appliedToRoleTagCount}/${totalAvailableWithRoleTag} (${applicationRate.toFixed(0)}%)`);

      eligible.push(studentInfo);

      // Check if student applied
      if (appliedEmails.has(email)) {
        applied.push(studentInfo);
      } else {
        missed.push(studentInfo);
      }
    });

    return { eligible, applied, missed };
  };

  const currentCompanies = useMemo(() => {
    return companiesData[activeTab] || [];
  }, [companiesData, activeTab]);

  // Filtering
  const filteredCompanies = useMemo(() => {
    return currentCompanies.filter(company => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (
          !company.company.toLowerCase().includes(query) &&
          !company.role.toLowerCase().includes(query) &&
          !company.roleTag.toLowerCase().includes(query)
        ) {
          return false;
        }
      }

      // Type filter
      if (filters.type !== 'all' && company.type.toLowerCase() !== filters.type) {
        return false;
      }

      // Category filter
      if (filters.category !== 'all' && company.roleTag !== filters.category) {
        return false;
      }

      // Status filter
      if (filters.status !== 'all') {
        if (filters.status === 'open' && company.openClose !== 'Open') return false;
        if (filters.status === 'closed' && company.openClose !== 'Close') return false;
        if (filters.status === 'urgent' && company.urgency !== 'urgent') return false;
        if (filters.status === 'soon' && company.urgency !== 'soon') return false;
        if (filters.status === 'no-apps' && company.totalApplications > 0) return false;
      }

      // Source filter
      if (filters.source !== 'all' && company.source !== filters.source) {
        return false;
      }

      // CTC filter
      if (filters.ctc !== 'all' && company.initialCTC) {
        const ctc = parseFloat(company.initialCTC.replace(/[^\d.]/g, ''));
        if (filters.ctc === 'low' && ctc >= 5) return false;
        if (filters.ctc === 'mid-low' && (ctc < 5 || ctc >= 10)) return false;
        if (filters.ctc === 'mid' && (ctc < 10 || ctc >= 15)) return false;
        if (filters.ctc === 'mid-high' && (ctc < 15 || ctc >= 20)) return false;
        if (filters.ctc === 'high' && ctc < 20) return false;
      }

      return true;
    });
  }, [currentCompanies, searchQuery, filters]);

  // Sorting
  const sortedCompanies = useMemo(() => {
    const sorted = [...filteredCompanies];
    sorted.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'company':
          comparison = a.company.localeCompare(b.company);
          break;
        case 'applications':
          comparison = a.totalApplications - b.totalApplications;
          break;
        case 'conversion':
          comparison = a.conversionRate - b.conversionRate;
          break;
        case 'offers':
          comparison = a.offeredCount - b.offeredCount;
          break;
        case 'deadline':
          // Sort by actual end date, not days remaining
          const dateA = a.endDateTime ? parseDateDDMMYYYY(a.endDateTime) : null;
          const dateB = b.endDateTime ? parseDateDDMMYYYY(b.endDateTime) : null;

          if (!dateA) return 1;
          if (!dateB) return -1;
          comparison = dateA.getTime() - dateB.getTime();
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [filteredCompanies, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getUrgencyStyle = (urgency: string) => {
    switch (urgency) {
      case 'urgent':
        return { backgroundColor: 'var(--error-light)', color: 'var(--error)', borderColor: 'var(--error)' };
      case 'soon':
        return { backgroundColor: 'var(--warning-light)', color: 'var(--warning)', borderColor: 'var(--warning)' };
      case 'closed':
        return { backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', borderColor: 'var(--border)' };
      default:
        return { backgroundColor: 'var(--success-light)', color: 'var(--success)', borderColor: 'var(--success)' };
    }
  };

  const getConversionColor = (rate: number) => {
    if (rate >= 20) return 'var(--success)';
    if (rate >= 10) return 'var(--warning)';
    return 'var(--error)';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="w-8 h-8 animate-spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  const stats = {
    total: sortedCompanies.length,
    open: sortedCompanies.filter(c => c.openClose === 'Open').length,
    applications: sortedCompanies.reduce((sum, c) => sum + c.totalApplications, 0),
    avgConversion: sortedCompanies.length > 0
      ? (sortedCompanies.reduce((sum, c) => sum + c.conversionRate, 0) / sortedCompanies.length).toFixed(1)
      : '0'
  };

  return (
    <div className="space-y-6">
      {/* Data Type Tabs */}
      <div className="flex gap-2 p-1 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
        <button
          onClick={() => setActiveTab('internship')}
          className="flex-1 px-4 py-2 rounded-md font-medium transition-colors"
          style={{
            backgroundColor: activeTab === 'internship' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'internship' ? 'white' : 'var(--text-primary)'
          }}
        >
          Internship
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className="flex-1 px-4 py-2 rounded-md font-medium transition-colors"
          style={{
            backgroundColor: activeTab === 'all' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'all' ? 'white' : 'var(--text-primary)'
          }}
        >
          All
        </button>
        <button
          onClick={() => setActiveTab('full-time')}
          className="flex-1 px-4 py-2 rounded-md font-medium transition-colors"
          style={{
            backgroundColor: activeTab === 'full-time' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'full-time' ? 'white' : 'var(--text-primary)'
          }}
        >
          Full-Time
        </button>
      </div>

      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Total Opportunities</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stats.total}</p>
            </div>
            <Building2 className="w-8 h-8" style={{ color: 'var(--primary)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Open</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--success)' }}>{stats.open}</p>
            </div>
            <CheckCircle className="w-8 h-8" style={{ color: 'var(--success)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Total Applications</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stats.applications}</p>
            </div>
            <Users className="w-8 h-8" style={{ color: 'var(--primary)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Avg Conversion</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stats.avgConversion}%</p>
            </div>
            <TrendingUp className="w-8 h-8" style={{ color: 'var(--primary)', opacity: 0.6 }} />
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="p-6 rounded-lg border space-y-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
          <input
            type="text"
            placeholder="Search company or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-md border outline-none"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)'
            }}
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="px-4 py-2 rounded-md border"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)'
            }}
          >
            <option value="all">All Types</option>
            <option value="internship">Internship</option>
            <option value="full-time">Full-Time</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-4 py-2 rounded-md border"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)'
            }}
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="urgent">Urgent (&lt;2 days)</option>
            <option value="soon">Closing Soon (&lt;7 days)</option>
            <option value="closed">Closed</option>
            <option value="no-apps">No Applications</option>
          </select>

          <button
            onClick={() => setFilters({ type: 'all', category: 'all', status: 'all', source: 'all', ctc: 'all' })}
            className="px-4 py-2 rounded-md border"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)'
            }}
          >
            Clear Filters
          </button>

          <button
            onClick={fetchAllCompaniesData}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-md"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'white'
            }}
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>

          <button
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-md border"
            style={{
              backgroundColor: 'var(--background)',
              borderColor: 'var(--border)',
              color: 'var(--text-primary)'
            }}
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Companies Table */}
      <div className="rounded-lg border overflow-hidden" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto scroll-smooth">
          <table className="w-full">
            <thead className="sticky top-0 z-10 border-b" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
              <tr>
                <th
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('company')}
                >
                  <div className="flex items-center gap-2">
                    Company + Role
                    {sortField === 'company' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  List Shared
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Category
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('applications')}
                >
                  <div className="flex items-center gap-2">
                    Applications
                    {sortField === 'applications' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('offers')}
                >
                  <div className="flex items-center gap-2">
                    Offers
                    {sortField === 'offers' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('conversion')}
                >
                  <div className="flex items-center gap-2">
                    Conversion
                    {sortField === 'conversion' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('deadline')}
                >
                  <div className="flex items-center gap-2">
                    Status
                    {sortField === 'deadline' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {sortedCompanies.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <Building2 className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--text-secondary)', opacity: 0.5 }} />
                    <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>
                      No companies found
                    </p>
                    <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
                      Try adjusting your filters
                    </p>
                  </td>
                </tr>
              ) : (
                sortedCompanies.map((company) => (
                    <tr
                      key={company.id}
                      className="hover:bg-opacity-50 transition-colors cursor-pointer"
                      style={{ backgroundColor: 'var(--surface)' }}
                      onClick={() => {
                        setSelectedCompany(company);
                        setModalTab('overview');
                      }}
                    >
                      {/* Company + Role */}
                      <td className="px-4 py-3">
                        <div>
                          <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                            {company.company}
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {company.role}
                          </div>
                          <div className="mt-1">
                            <span
                              className="px-2 py-0.5 rounded text-xs font-medium"
                              style={{
                                backgroundColor: company.type === 'Internship' ? 'var(--info-light)' : 'var(--primary-20)',
                                color: company.type === 'Internship' ? 'var(--info)' : 'var(--primary)'
                              }}
                            >
                              {company.type}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* List Shared (Deadline Date) */}
                      <td className="px-4 py-3">
                        <div className="text-xs" style={{ color: 'var(--text-primary)' }}>
                          {company.endDateTime ? (() => {
                            const date = parseDateDDMMYYYY(company.endDateTime);
                            return date ? date.toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            }) : company.endDateTime;
                          })() : (
                            <span style={{ color: 'var(--text-secondary)' }}>-</span>
                          )}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3">
                        {company.roleTag && (
                          <span className="px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: 'var(--primary-20)', color: 'var(--primary)' }}>
                            {company.roleTag}
                          </span>
                        )}
                      </td>

                      {/* Applications */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
                          <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                            {company.totalApplications}
                          </span>
                        </div>
                      </td>

                      {/* Offers */}
                      <td className="px-4 py-3">
                        <div>
                          <div className="font-semibold text-sm" style={{ color: 'var(--success)' }}>
                            {company.offeredCount}
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {company.acceptedCount} accepted
                          </div>
                        </div>
                      </td>

                      {/* Conversion */}
                      <td className="px-4 py-3">
                        <div
                          className="font-bold text-sm"
                          style={{ color: getConversionColor(company.conversionRate) }}
                        >
                          {company.conversionRate.toFixed(1)}%
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <div
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border"
                          style={getUrgencyStyle(company.urgency)}
                        >
                          {company.openClose === 'Open' ? (
                            <>
                              <CheckCircle className="w-3 h-3" />
                              Open
                              {company.daysRemaining !== undefined && (
                                <span className="ml-1">({company.daysRemaining}d)</span>
                              )}
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" />
                              Closed
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedCompany && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
          onClick={() => setSelectedCompany(null)}
        >
          <div
            className="rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto relative"
            style={{ backgroundColor: 'var(--surface)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-20 p-6 border-b flex items-center justify-between backdrop-blur-sm" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
              <div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {selectedCompany.company}
                </h2>
                <p className="text-lg mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {selectedCompany.role}
                </p>
              </div>
              <button
                onClick={() => setSelectedCompany(null)}
                className="p-2 rounded-md hover:bg-opacity-10 transition-colors"
                style={{ backgroundColor: 'var(--background)' }}
              >
                <X className="w-6 h-6" style={{ color: 'var(--text-primary)' }} />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="border-b" style={{ borderColor: 'var(--border)' }}>
              <div className="flex gap-4 px-6">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'pipeline', label: 'Pipeline' },
                  { id: 'students', label: `Students (${selectedCompany.applicants.length})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setModalTab(tab.id as any)}
                    className="py-3 px-2 border-b-2 font-medium transition-colors"
                    style={{
                      borderColor: modalTab === tab.id ? 'var(--primary)' : 'transparent',
                      color: modalTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {modalTab === 'overview' && (
                <div className="space-y-6">
                  {/* Quick Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="w-5 h-5" style={{ color: 'var(--success)' }} />
                        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>On Time</span>
                      </div>
                      <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                        {selectedCompany.onTimeSubmissions}/{selectedCompany.totalApplications}
                      </div>
                      <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {selectedCompany.totalApplications > 0 ? ((selectedCompany.onTimeSubmissions / selectedCompany.totalApplications) * 100).toFixed(0) : 0}% submitted on time
                      </div>
                    </div>

                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-5 h-5" style={{ color: 'var(--info)' }} />
                        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Assignment</span>
                      </div>
                      <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                        {selectedCompany.assignmentRequired ? 'Required' : 'Not Required'}
                      </div>
                      <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {selectedCompany.assignmentRequired ? 'Must complete assignment' : 'Direct application'}
                      </div>
                    </div>

                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                      <div className="flex items-center gap-2 mb-2">
                        <XCircle className="w-5 h-5" style={{ color: 'var(--error)' }} />
                        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Rejection Rate</span>
                      </div>
                      <div className="text-2xl font-bold" style={{ color: 'var(--error)' }}>
                        {selectedCompany.totalApplications > 0 ? ((selectedCompany.rejectedCount / selectedCompany.totalApplications) * 100).toFixed(0) : 0}%
                      </div>
                      <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {selectedCompany.rejectedCount} of {selectedCompany.totalApplications} rejected
                      </div>
                    </div>

                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-5 h-5" style={{ color: selectedCompany.shouldHaveApplied.length > 0 ? 'var(--warning)' : 'var(--success)' }} />
                        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Should Have Applied</span>
                      </div>
                      <div className="text-2xl font-bold" style={{ color: selectedCompany.shouldHaveApplied.length > 0 ? 'var(--warning)' : 'var(--success)' }}>
                        {selectedCompany.shouldHaveApplied.length}
                      </div>
                      <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        students missed opportunity
                      </div>
                    </div>
                  </div>

                  {/* Missed Opportunities Warning */}
                  {selectedCompany.shouldHaveApplied.length > 0 && (
                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--warning-light)', borderColor: 'var(--warning)' }}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5" style={{ color: 'var(--warning)' }} />
                          <span className="font-semibold" style={{ color: 'var(--warning)' }}>
                            Missed Opportunities - Students Who Should Have Applied
                          </span>
                        </div>
                        <div className="text-sm font-medium" style={{ color: 'var(--warning)' }}>
                          {selectedCompany.appliedStudents.length}/{selectedCompany.eligibleStudents.length} Applied ({((selectedCompany.appliedStudents.length / selectedCompany.eligibleStudents.length) * 100).toFixed(0)}%)
                        </div>
                      </div>
                      <div className="space-y-2">
                        {selectedCompany.shouldHaveApplied.map((student, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-sm" style={{ color: 'var(--text-primary)' }}>
                            <span>•</span>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="font-medium">{student.studentName}</span>
                                  <span className="mx-2" style={{ color: 'var(--text-secondary)' }}>({student.rollNumber})</span>
                                  <span style={{ color: 'var(--text-secondary)' }}>- Preferred: {student.preferredRole}</span>
                                </div>
                                {student.totalAvailable !== undefined && student.totalApplied !== undefined && (
                                  <div className="text-xs font-medium" style={{
                                    color: (student.applicationRate || 0) >= 50 ? 'var(--success)' : (student.applicationRate || 0) >= 25 ? 'var(--warning)' : 'var(--error)'
                                  }}>
                                    {student.totalApplied}/{student.totalAvailable} ({student.applicationRate?.toFixed(0)}%)
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Metric Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                      <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Total Applications</div>
                      <div className="text-3xl font-bold" style={{ color: 'var(--primary)' }}>{selectedCompany.totalApplications}</div>
                    </div>

                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                      <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Offers Made</div>
                      <div className="text-3xl font-bold" style={{ color: 'var(--success)' }}>{selectedCompany.offeredCount}</div>
                      <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{selectedCompany.acceptedCount} accepted</div>
                    </div>

                    <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                      <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Conversion Rate</div>
                      <div className="text-3xl font-bold" style={{ color: getConversionColor(selectedCompany.conversionRate) }}>
                        {selectedCompany.conversionRate.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {/* Student Application Tracker */}
                  <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                    <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                      Student Application Tracker
                    </h3>

                    {(() => {
                      // Use the tracked eligible/applied/missed students
                      const totalEligible = selectedCompany.eligibleStudents.length;
                      const totalApplied = selectedCompany.appliedStudents.length;
                      const totalMissed = selectedCompany.shouldHaveApplied.length;
                      const applicationRate = totalEligible > 0 ? (totalApplied / totalEligible) * 100 : 0;

                      return (
                        <>
                          {/* Summary Stats */}
                          <div className="grid grid-cols-3 gap-4 mb-4">
                            <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
                              <div className="text-2xl font-bold" style={{ color: 'var(--success)' }}>
                                {totalApplied}
                              </div>
                              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Applied</div>
                            </div>
                            <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
                              <div className="text-2xl font-bold" style={{ color: 'var(--error)' }}>
                                {totalMissed}
                              </div>
                              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Missed</div>
                            </div>
                            <div className="text-center p-3 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
                              <div className="text-2xl font-bold" style={{
                                color: applicationRate >= 75 ? 'var(--success)' : applicationRate >= 50 ? 'var(--warning)' : 'var(--error)'
                              }}>
                                {applicationRate.toFixed(0)}%
                              </div>
                              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Application Rate</div>
                            </div>
                          </div>

                          {/* Application Rate Progress Bar */}
                          <div className="mb-4">
                            <div className="flex justify-between text-xs mb-2">
                              <span style={{ color: 'var(--text-secondary)' }}>Target: 25% of role-matched students</span>
                              <span style={{
                                color: applicationRate >= 25 ? 'var(--success)' : 'var(--warning)'
                              }}>
                                {applicationRate >= 25 ? '✓ Target Met' : '⚠ Below Target'}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="h-2 rounded-full transition-all"
                                style={{
                                  width: `${Math.min(applicationRate, 100)}%`,
                                  backgroundColor: applicationRate >= 75 ? 'var(--success)' : applicationRate >= 50 ? 'var(--warning)' : 'var(--error)'
                                }}
                              />
                            </div>
                          </div>

                          {/* Expected vs Actual */}
                          <div className="p-3 rounded-md text-sm" style={{ backgroundColor: 'var(--surface)' }}>
                            <div className="flex justify-between mb-1">
                              <span style={{ color: 'var(--text-secondary)' }}>Students with matching role preference:</span>
                              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{totalEligible}</span>
                            </div>
                            <div className="flex justify-between mb-1">
                              <span style={{ color: 'var(--text-secondary)' }}>Minimum expected applications (25%):</span>
                              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                {Math.ceil(totalEligible * 0.25)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span style={{ color: 'var(--text-secondary)' }}>Actual applications:</span>
                              <span className="font-semibold" style={{
                                color: totalApplied >= Math.ceil(totalEligible * 0.25) ? 'var(--success)' : 'var(--error)'
                              }}>
                                {totalApplied}
                              </span>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Pipeline Progress */}
                  <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                    <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Pipeline Progress</h3>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span style={{ color: 'var(--text-secondary)' }}>Applied</span>
                          <span style={{ color: 'var(--text-primary)' }}>{selectedCompany.appliedCount}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div className="h-2 rounded-full" style={{ width: '100%', backgroundColor: 'var(--primary)' }} />
                        </div>
                      </div>

                      {selectedCompany.screeningCount > 0 && (
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span style={{ color: 'var(--text-secondary)' }}>Screening</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedCompany.screeningCount}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div className="h-2 rounded-full" style={{ width: `${(selectedCompany.screeningCount / selectedCompany.appliedCount) * 100}%`, backgroundColor: 'var(--info)' }} />
                          </div>
                        </div>
                      )}

                      {selectedCompany.offeredCount > 0 && (
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span style={{ color: 'var(--text-secondary)' }}>Offered</span>
                            <span style={{ color: 'var(--text-primary)' }}>{selectedCompany.offeredCount}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div className="h-2 rounded-full" style={{ width: `${(selectedCompany.offeredCount / selectedCompany.appliedCount) * 100}%`, backgroundColor: 'var(--success)' }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'students' && (
                <div className="space-y-4">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--text-secondary)' }}>Name</th>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--text-secondary)' }}>Batch</th>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--text-secondary)' }}>On Time</th>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--text-secondary)' }}>Applied</th>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--text-secondary)' }}>Stage</th>
                        <th className="px-4 py-2 text-left text-xs font-medium uppercase" style={{ color: 'var(--text-secondary)' }}>Offer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedCompany.applicants.map((applicant, idx) => (
                        <tr key={idx} className="border-b" style={{ borderColor: 'var(--border)' }}>
                          <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>{applicant.fullName}</td>
                          <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{applicant.batch}</td>
                          <td className="px-4 py-3">{applicant.onTime ? '✓' : '✗'}</td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{applicant.appliedDate}</td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>{applicant.currentStage}</td>
                          <td className="px-4 py-3">
                            {applicant.offeredCTC ? (
                              <span style={{ color: 'var(--success)' }}>✓ {applicant.offeredCTC}</span>
                            ) : (
                              <span style={{ color: 'var(--text-secondary)' }}>-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {modalTab === 'pipeline' && (
                <div className="space-y-6">
                  {/* Pipeline Breakdown */}
                  <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                    <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <Target className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                      Pipeline Breakdown
                    </h3>

                    {/* Rounds Info */}
                    {selectedCompany.roundsInfo && (
                      <div className="mb-4 p-3 rounded-md" style={{ backgroundColor: 'var(--surface)' }}>
                        <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Interview Structure</div>
                        <div className="text-sm" style={{ color: 'var(--text-primary)' }}>{selectedCompany.roundsInfo}</div>
                      </div>
                    )}

                    {/* Stage-by-stage table */}
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                          <th className="text-left py-2 px-3" style={{ color: 'var(--text-secondary)' }}>Stage</th>
                          <th className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>Count</th>
                          <th className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>% of Applied</th>
                          <th className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>Drop-off</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                          <td className="py-2 px-3" style={{ color: 'var(--text-primary)' }}>Applied</td>
                          <td className="text-right py-2 px-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{selectedCompany.appliedCount}</td>
                          <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>100%</td>
                          <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>-</td>
                        </tr>
                        {selectedCompany.screeningCount > 0 && (
                          <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                            <td className="py-2 px-3" style={{ color: 'var(--text-primary)' }}>Screening</td>
                            <td className="text-right py-2 px-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{selectedCompany.screeningCount}</td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>
                              {((selectedCompany.screeningCount / selectedCompany.appliedCount) * 100).toFixed(0)}%
                            </td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--error)' }}>
                              {selectedCompany.appliedCount - selectedCompany.screeningCount}
                            </td>
                          </tr>
                        )}
                        {selectedCompany.round1Count > 0 && (
                          <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                            <td className="py-2 px-3" style={{ color: 'var(--text-primary)' }}>Round 1</td>
                            <td className="text-right py-2 px-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{selectedCompany.round1Count}</td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>
                              {((selectedCompany.round1Count / selectedCompany.appliedCount) * 100).toFixed(0)}%
                            </td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--error)' }}>
                              {selectedCompany.screeningCount - selectedCompany.round1Count}
                            </td>
                          </tr>
                        )}
                        {selectedCompany.round2Count > 0 && (
                          <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                            <td className="py-2 px-3" style={{ color: 'var(--text-primary)' }}>Round 2</td>
                            <td className="text-right py-2 px-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{selectedCompany.round2Count}</td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>
                              {((selectedCompany.round2Count / selectedCompany.appliedCount) * 100).toFixed(0)}%
                            </td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--error)' }}>
                              {selectedCompany.round1Count - selectedCompany.round2Count}
                            </td>
                          </tr>
                        )}
                        {selectedCompany.round3Count > 0 && (
                          <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                            <td className="py-2 px-3" style={{ color: 'var(--text-primary)' }}>Round 3</td>
                            <td className="text-right py-2 px-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{selectedCompany.round3Count}</td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>
                              {((selectedCompany.round3Count / selectedCompany.appliedCount) * 100).toFixed(0)}%
                            </td>
                            <td className="text-right py-2 px-3" style={{ color: 'var(--error)' }}>
                              {selectedCompany.round2Count - selectedCompany.round3Count}
                            </td>
                          </tr>
                        )}
                        <tr className="border-b font-semibold" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--success-light)' }}>
                          <td className="py-2 px-3" style={{ color: 'var(--success)' }}>Offered</td>
                          <td className="text-right py-2 px-3" style={{ color: 'var(--success)' }}>{selectedCompany.offeredCount}</td>
                          <td className="text-right py-2 px-3" style={{ color: 'var(--success)' }}>
                            {selectedCompany.conversionRate.toFixed(0)}%
                          </td>
                          <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>-</td>
                        </tr>
                        <tr style={{ backgroundColor: 'var(--info-light)' }}>
                          <td className="py-2 px-3 font-semibold" style={{ color: 'var(--info)' }}>Accepted</td>
                          <td className="text-right py-2 px-3 font-semibold" style={{ color: 'var(--info)' }}>{selectedCompany.acceptedCount}</td>
                          <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>
                            {selectedCompany.appliedCount > 0 ? ((selectedCompany.acceptedCount / selectedCompany.appliedCount) * 100).toFixed(0) : 0}%
                          </td>
                          <td className="text-right py-2 px-3" style={{ color: 'var(--text-secondary)' }}>-</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                </div>
              )}

              {/* Job Details Section - Always visible */}
              <div className="p-4 rounded-lg border mt-6" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <FileText className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                  Job Details
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Timeline */}
                  <div>
                    <div className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Timeline</div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Opens</div>
                          <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            {selectedCompany.startDateTime || 'N/A'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Deadline</div>
                          <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            {selectedCompany.endDateTime || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* CTC & Source */}
                  <div>
                    <div className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Compensation & Source</div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold" style={{ color: 'var(--text-secondary)' }}>₹</span>
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Initial CTC</div>
                          <div className="text-sm font-semibold" style={{ color: 'var(--success)' }}>
                            {selectedCompany.initialCTC || 'Not specified'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Source</div>
                          <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            {selectedCompany.source || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Job Description */}
                {selectedCompany.jobDetails && (
                  <div className="mt-4 p-4 rounded-md" style={{ backgroundColor: 'var(--surface)' }}>
                    <div
                      className="text-sm prose prose-sm max-w-none"
                      style={{ color: 'var(--text-primary)' }}
                      dangerouslySetInnerHTML={{ __html: selectedCompany.jobDetails }}
                    />
                  </div>
                )}

                {/* Responses Sheet Link */}
                {selectedCompany.responsesSheet && (
                  <div className="mt-2">
                    <a
                      href={selectedCompany.responsesSheet}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium border"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                    >
                      <FileText className="w-4 h-4" />
                      View Responses Sheet
                    </a>
                  </div>
                )}
              </div>

              {/* Insights Section - Always visible */}
              <div className="p-4 rounded-lg border mt-6" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <BarChart3 className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                  Insights & Feedback
                </h3>

                {/* Team Feedback */}
                {selectedCompany.teamFeedback && (
                  <div className="mb-4 p-3 rounded-md" style={{ backgroundColor: 'var(--surface)' }}>
                    <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Team Feedback</div>
                    <div className="text-sm" style={{ color: 'var(--text-primary)' }}>{selectedCompany.teamFeedback}</div>
                  </div>
                )}

                {/* Team Comments */}
                {selectedCompany.teamComments && selectedCompany.teamComments.length > 0 && (
                  <div className="mb-4">
                    <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Team Comments</div>
                    <div className="space-y-2">
                      {selectedCompany.teamComments.map((comment, idx) => (
                        <div key={idx} className="p-2 rounded text-sm" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}>
                          {comment}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Student Feedback */}
                {selectedCompany.studentFeedback && selectedCompany.studentFeedback.length > 0 && (
                  <div>
                    <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Student Feedback</div>
                    <div className="space-y-2">
                      {selectedCompany.studentFeedback.map((fb, idx) => (
                        <div key={idx} className="p-3 rounded border" style={{ borderColor: 'var(--border)' }}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{fb.studentName}</span>
                            <span className="text-xs px-2 py-0.5 rounded" style={{
                              backgroundColor: fb.status.toLowerCase().includes('offer') ? 'var(--success-light)' : 'var(--surface)',
                              color: fb.status.toLowerCase().includes('offer') ? 'var(--success)' : 'var(--text-secondary)'
                            }}>
                              {fb.status}
                            </span>
                          </div>
                          <div className="text-sm" style={{ color: 'var(--text-primary)' }}>{fb.feedback}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* No feedback available */}
                {!selectedCompany.teamFeedback &&
                 (!selectedCompany.teamComments || selectedCompany.teamComments.length === 0) &&
                 (!selectedCompany.studentFeedback || selectedCompany.studentFeedback.length === 0) && (
                  <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
                    <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No feedback available yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
