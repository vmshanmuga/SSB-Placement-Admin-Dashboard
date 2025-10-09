import { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  Users,
  DollarSign,
  TrendingUp,
  FileText,
  UserCheck,
  RefreshCw,
  Download,
  Search,
  Calendar,
  X,
  ChevronDown,
  ChevronUp,
  Target,
  Award,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  Trophy,
  Building2,
  Briefcase
} from 'lucide-react';
import placementService from '@/services/placementService';

type DataType = 'all' | 'internship' | 'full-time' | 'ppo';

interface AnalyticsData {
  totalStudents: number;
  averageCTC: number;
  interviewToHireRatio: number;
  totalApplications: number;
  uniqueApplicants: number;
  uniqueCompanies: number;
  funnel: {
    applications: number;
    shortlisted: number;
    interviewed: number;
    offered: number;
    accepted: number;
  };
  placedStudents: PlacedStudent[];
  unplacedStudents: UnplacedStudent[];
  avgSalary?: string;
  medianSalary?: string;
  totalPlaced?: number;
  interviewConversionRate?: number;
}

interface PlacedStudent {
  name: string;
  email: string;
  company: string;
  role: string;
  ctc: number | string;
  offersCount: number;
  batch: string;
  acceptanceStatus: string;
}

interface UnplacedStudent {
  name: string;
  email: string;
  totalApps: number;
  resumeRejects: number;
  interviewRejects: number;
  lastAppDate: string;
  batch: string;
  applications?: number;
}

interface DemandSupplyData {
  totalStudents: number;
  totalOpportunities: number;
  comparison: {
    role: string;
    demandCount: number;
    demandPercentage: string;
    supplyCount: number;
    supplyPercentage: string;
    matchStatus: string;
  }[];
}

interface HikeData {
  avgHike: string;
  medianHike: string;
  totalWithHikeData: number;
  totalPlaced: number;
  topHikes: any[];
  hikeDistribution: Record<string, number>;
  allHikes?: any[];
}

interface MonthlyMetrics {
  totalAppsReceived: number;
  uniqueApplicants: number;
  interviewsScheduled: number;
  interviewsCompleted: number;
  rejectedPostInterview: number;
  ongoingInterviews: number;
  completionRate: string;
  postInterviewSuccessRate: string;
}

interface TopCompanies {
  topByAcceptance: any[];
  topByHireRatio: any[];
  topByCTC: any[];
}

interface TimelineData {
  avgDaysToOffer: string;
  fastestCompany: string;
  fastestDays: number;
  slowestCompany: string;
  slowestDays: number;
}

interface RolePreference {
  totalPlaced: number;
  gotPref1: number;
  gotPref1Percent: string;
  gotPref2: number;
  gotPref2Percent: string;
  gotNeither: number;
  gotNeitherPercent: string;
}

interface StudentDistribution {
  distribution: {
    range: string;
    studentCount: number;
    successfulCount: number;
    successRate: string;
  }[];
  totalStudents: number;
}

const API_BASE_URL = 'https://script.google.com/macros/s/AKfycbw-RfFHUTOivCUTT25HWtxFtb6Wi6IO0pWLkf7-gJ4hGGNXM5fhjYaSKf-mfVoMntL3Wg/exec';

// Skeleton loading components
const MetricSkeleton = () => (
  <div className="p-6 rounded-lg border animate-pulse" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <div className="h-4 bg-gray-300 rounded w-24 mb-3"></div>
        <div className="h-8 bg-gray-300 rounded w-20"></div>
      </div>
      <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
    </div>
  </div>
);

const ChartSkeleton = () => (
  <div className="p-6 rounded-lg border animate-pulse" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
    <div className="h-6 bg-gray-300 rounded w-40 mb-4"></div>
    <div className="h-64 bg-gray-300 rounded"></div>
  </div>
);

const TableSkeleton = () => (
  <div className="p-6 rounded-lg border animate-pulse" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
    <div className="h-6 bg-gray-300 rounded w-48 mb-4"></div>
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="flex items-center space-x-4">
          <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
          <div className="flex-1">
            <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-gray-300 rounded w-1/2"></div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const TabsSkeleton = () => (
  <div className="flex space-x-1 p-1 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--background)' }}>
    {[1, 2, 3].map(i => (
      <div key={i} className="flex-1 h-10 bg-gray-300 rounded"></div>
    ))}
  </div>
);

interface AnalyticsPageProps {
  data?: Record<string, any>;
  onRefresh?: () => Promise<void>;
}

export default function AnalyticsPage({ data: propsData, onRefresh }: AnalyticsPageProps = {}) {
  const [dataType, setDataType] = useState<DataType>('all');
  const [viewLevel, setViewLevel] = useState<'student' | 'company'>('student');
  const [loading, setLoading] = useState(propsData ? false : true);
  const [error, setError] = useState<string | null>(null);

  // Company Level states
  const [selectedCompany, setSelectedCompany] = useState<string>('');
  const [allCompaniesData, setAllCompaniesData] = useState<any[]>([]);

  // Cached data for each tab - initialize with props data if available
  const [cachedAnalytics, setCachedAnalytics] = useState<Record<DataType, AnalyticsData | null>>({
    'all': propsData?.all || null,
    'internship': propsData?.internship || null,
    'full-time': propsData?.['full-time'] || null,
    'ppo': null
  });

  const [cachedDemandSupply, setCachedDemandSupply] = useState<Record<DataType, DemandSupplyData | null>>({
    'all': null,
    'internship': null,
    'full-time': null,
    'ppo': null
  });

  // Additional analytics data
  const [hikeData, setHikeData] = useState<HikeData | null>(null);
  const [monthlyMetrics, setMonthlyMetrics] = useState<MonthlyMetrics | null>(null);
  const [topCompanies, setTopCompanies] = useState<TopCompanies | null>(null);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [rolePreference, setRolePreference] = useState<RolePreference | null>(null);
  const [studentDistribution, setStudentDistribution] = useState<StudentDistribution | null>(null);

  // Collapsible sections state
  const [sectionsCollapsed, setSectionsCollapsed] = useState({
    metrics: false,
    funnel: false,
    placement: false,
    demand: false,
    monthly: false,
    insights: false
  });

  // Modal states
  const [studentFunnelModalOpen, setStudentFunnelModalOpen] = useState(false);
  const [selectedStudentEmail, setSelectedStudentEmail] = useState<string | null>(null);
  const [salaryBreakdownModalOpen, setSalaryBreakdownModalOpen] = useState(false);
  const [funnelStageModalOpen, setFunnelStageModalOpen] = useState(false);
  const [selectedFunnelStage, setSelectedFunnelStage] = useState<string | null>(null);
  const [hikeAnalysisModalOpen, setHikeAnalysisModalOpen] = useState(false);
  const [interviewConversionModalOpen, setInterviewConversionModalOpen] = useState(false);
  const [unplacedStudentModalOpen, setUnplacedStudentModalOpen] = useState(false);

  // Filters
  const [companyFilter, setCompanyFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Sorting states
  const [placedSort, setPlacedSort] = useState<{field: string; direction: 'asc' | 'desc'}>({
    field: 'name',
    direction: 'asc'
  });
  const [unplacedSort, setUnplacedSort] = useState<{field: string; direction: 'asc' | 'desc'}>({
    field: 'name',
    direction: 'asc'
  });

  // Current data based on selected tab
  const analyticsData = cachedAnalytics[dataType];
  const demandSupplyData = cachedDemandSupply[dataType];

  // Get unique companies and students from analytics data
  const uniqueCompanies = useMemo(() => {
    if (!analyticsData) return [];
    const companies = new Set<string>();

    // Get companies from placed students
    analyticsData.placedStudents.forEach(s => {
      if (s.company) companies.add(s.company);
    });

    return Array.from(companies).sort();
  }, [analyticsData]);

  const uniqueStudents = useMemo(() => {
    if (!analyticsData) return [];
    const students = new Set<string>();

    // Get students from both placed and unplaced
    analyticsData.placedStudents.forEach(s => {
      if (s.name) students.add(s.name);
    });
    analyticsData.unplacedStudents.forEach(s => {
      if (s.name) students.add(s.name);
    });

    return Array.from(students).sort();
  }, [analyticsData]);

  // Get ALL unique companies for Company Level view
  const allUniqueCompanies = useMemo(() => {
    if (!allCompaniesData || allCompaniesData.length === 0) return [];
    const companies = new Set<string>();

    allCompaniesData.forEach((record: any) => {
      const companyName = record['Company Name'] || record.company;
      if (companyName) companies.add(companyName);
    });

    return Array.from(companies).sort();
  }, [allCompaniesData]);

  // Company Level aggregated stats
  const companyLevelStats = useMemo(() => {
    if (!allCompaniesData || allCompaniesData.length === 0) return null;

    const totalCompanies = allUniqueCompanies.length;
    const totalApplicationsAll = allCompaniesData.length;
    const uniqueStudentsAll = new Set(allCompaniesData.map((r: any) => r['Student Email'] || r.email)).size;
    const offeredCount = allCompaniesData.filter((r: any) =>
      (r['Offered?'] || r.offered || '').toLowerCase() === 'yes'
    ).length;

    // Company-wise stats
    const companyStats = new Map<string, { applications: number, students: Set<string>, offered: number }>();
    allCompaniesData.forEach((record: any) => {
      const companyName = record['Company Name'] || record.company;
      if (!companyName) return;

      if (!companyStats.has(companyName)) {
        companyStats.set(companyName, { applications: 0, students: new Set(), offered: 0 });
      }
      const stats = companyStats.get(companyName)!;
      stats.applications++;
      stats.students.add(record['Student Email'] || record.email);
      if ((record['Offered?'] || record.offered || '').toLowerCase() === 'yes') {
        stats.offered++;
      }
    });

    // Role tag distribution
    const roleTagDistribution = new Map<string, number>();
    allCompaniesData.forEach((record: any) => {
      const roleTag = record['Role Tag'] || record.roleTag || 'Other';
      roleTagDistribution.set(roleTag, (roleTagDistribution.get(roleTag) || 0) + 1);
    });

    return {
      totalCompanies,
      totalApplicationsAll,
      uniqueStudentsAll,
      offeredCount,
      companyStats,
      roleTagDistribution
    };
  }, [allCompaniesData, allUniqueCompanies]);

  // Load data for a specific data type
  const loadDataForType = async (type: DataType) => {
    try {
      const params = new URLSearchParams({
        action: 'getAnalyticsData',
        dataType: type
      });

      if (companyFilter) params.append('companyFilter', companyFilter);
      if (studentFilter) params.append('studentFilter', studentFilter);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      // Build demand-supply params with date filters
      const demandSupplyParams = new URLSearchParams({
        action: 'getDemandSupplyAnalysis',
        dataType: type
      });
      if (startDate) demandSupplyParams.append('startDate', startDate);
      if (endDate) demandSupplyParams.append('endDate', endDate);

      const [analyticsResponse, demandSupplyResponse] = await Promise.all([
        fetch(`${API_BASE_URL}?${params.toString()}`),
        fetch(`${API_BASE_URL}?${demandSupplyParams.toString()}`)
      ]);

      const [analyticsResult, demandSupplyResult] = await Promise.all([
        analyticsResponse.json(),
        demandSupplyResponse.json()
      ]);

      if (analyticsResult.success) {
        setCachedAnalytics(prev => ({
          ...prev,
          [type]: analyticsResult.data
        }));
      }

      if (demandSupplyResult.success) {
        setCachedDemandSupply(prev => ({
          ...prev,
          [type]: demandSupplyResult.data
        }));
      }

      return { success: analyticsResult.success && demandSupplyResult.success };
    } catch (err) {
      console.error(`Error loading data for ${type}:`, err);
      return { success: false, error: err };
    }
  };

  // Load all data types on mount
  const loadAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🚀 Loading analytics data for all tabs...');

      // Load all three data types in parallel
      const results = await Promise.allSettled([
        loadDataForType('all'),
        loadDataForType('internship'),
        loadDataForType('full-time'),
        // Load additional analytics
        loadAdditionalAnalytics()
      ]);

      // Check if any failed
      const anyFailed = results.some(r => r.status === 'rejected');
      if (anyFailed) {
        setError('Failed to load some analytics data');
      }

      console.log('✅ All analytics data loaded');
    } catch (err) {
      console.error('Error loading all data:', err);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // Load additional analytics (hike, monthly, insights)
  const loadAdditionalAnalytics = async () => {
    try {
      // Build query params with date filters
      const buildParams = (action: string) => {
        const params = new URLSearchParams({
          action,
          dataType
        });
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        return params.toString();
      };

      const [
        hikeResponse,
        monthlyResponse,
        topCompaniesResponse,
        timelineResponse,
        rolePreferenceResponse,
        studentDistResponse
      ] = await Promise.all([
        fetch(`${API_BASE_URL}?${buildParams('getHikeAnalysis')}`),
        fetch(`${API_BASE_URL}?${buildParams('getMonthlyActivityMetrics')}`),
        fetch(`${API_BASE_URL}?${buildParams('getTopPerformingCompanies')}`),
        fetch(`${API_BASE_URL}?${buildParams('getTimelineAnalysis')}`),
        fetch(`${API_BASE_URL}?${buildParams('getRolePreferenceAccuracy')}`),
        fetch(`${API_BASE_URL}?${buildParams('getStudentPerformanceDistribution')}`)
      ]);

      const [
        hikeResult,
        monthlyResult,
        topCompaniesResult,
        timelineResult,
        rolePreferenceResult,
        studentDistResult
      ] = await Promise.all([
        hikeResponse.json(),
        monthlyResponse.json(),
        topCompaniesResponse.json(),
        timelineResponse.json(),
        rolePreferenceResponse.json(),
        studentDistResponse.json()
      ]);

      if (hikeResult.success) setHikeData(hikeResult.data);
      if (monthlyResult.success) setMonthlyMetrics(monthlyResult.data);
      if (topCompaniesResult.success) setTopCompanies(topCompaniesResult.data);
      if (timelineResult.success) setTimelineData(timelineResult.data);
      if (rolePreferenceResult.success) setRolePreference(rolePreferenceResult.data);
      if (studentDistResult.success) setStudentDistribution(studentDistResult.data);
    } catch (err) {
      console.error('Error loading additional analytics:', err);
    }
  };

  // Load data for current filters (applies filters to current tab only)
  const loadFilteredData = async () => {
    try {
      setError(null);
      await loadDataForType(dataType);
    } catch (err) {
      console.error('Error loading filtered data:', err);
      setError('Failed to load filtered data');
    }
  };

  // Initial load
  useEffect(() => {
    // If we have props data, use it and skip initial load
    if (propsData && (propsData.all || propsData.internship || propsData['full-time'])) {
      console.log('✅ Using pre-loaded analytics data from context');
      setLoading(false);
    } else {
      loadAllData();
    }
  }, []);

  // Auto-reload analytics data when filters change (date, company, student filters, or dataType)
  useEffect(() => {
    // Skip initial mount - loadAllData() handles that
    if (cachedAnalytics['all'] === null && cachedAnalytics['internship'] === null && cachedAnalytics['full-time'] === null) {
      return;
    }

    // Reload current dataType with filters applied (silently, without loading indicator)
    const reloadData = async () => {
      try {
        await Promise.all([
          loadDataForType(dataType),
          loadAdditionalAnalytics()
        ]);
      } catch (err) {
        console.error('Error reloading data with filters:', err);
      }
    };

    reloadData();
  }, [startDate, endDate, companyFilter, studentFilter, dataType]);

  // Fetch companies data for both Student and Company Level views (needed for funnel details)
  useEffect(() => {
    fetchCompaniesData();
  }, [viewLevel, dataType, startDate, endDate]);

  const fetchCompaniesData = async () => {
    try {
      const params: any = { dataType };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const companiesResponse = await placementService.getFilteredData(params);
      setAllCompaniesData(companiesResponse || []);
    } catch (error) {
      console.error('Error fetching companies data:', error);
      setError('Failed to load companies data');
    }
  };

  // Calculate tab counts
  const tabCounts = useMemo(() => {
    return {
      'all': cachedAnalytics['all']?.totalStudents || 0,
      'internship': cachedAnalytics['internship']?.totalStudents || 0,
      'full-time': cachedAnalytics['full-time']?.totalStudents || 0,
      'ppo': cachedAnalytics['ppo']?.totalStudents || 0
    };
  }, [cachedAnalytics]);

  const tabs = [
    { id: 'internship' as DataType, label: 'Internship', count: tabCounts.internship },
    { id: 'all' as DataType, label: 'All Details', count: tabCounts.all },
    { id: 'full-time' as DataType, label: 'Full-Time', count: tabCounts['full-time'] },
    { id: 'ppo' as DataType, label: 'PPO', count: tabCounts.ppo }
  ];

  // Format CTC
  const formatCTC = (ctc: number | string): string => {
    if (!ctc) return 'N/A';
    const numValue = typeof ctc === 'string' ? parseFloat(ctc.replace(/,/g, '')) : ctc;
    if (isNaN(numValue)) return String(ctc);

    if (numValue >= 100000) {
      return `₹${(numValue / 100000).toFixed(2)}L`;
    }
    return `₹${numValue.toLocaleString()}`;
  };

  // Calculate funnel conversion rates
  const funnelConversions = useMemo(() => {
    if (!analyticsData) return null;

    const { funnel } = analyticsData;
    return {
      appToShortlist: funnel.applications > 0
        ? ((funnel.shortlisted / funnel.applications) * 100).toFixed(1)
        : '0',
      shortlistToInterview: funnel.shortlisted > 0
        ? ((funnel.interviewed / funnel.shortlisted) * 100).toFixed(1)
        : '0',
      interviewToOffer: funnel.interviewed > 0
        ? ((funnel.offered / funnel.interviewed) * 100).toFixed(1)
        : '0',
      offerToAccept: funnel.offered > 0
        ? ((funnel.accepted / funnel.offered) * 100).toFixed(1)
        : '0'
    };
  }, [analyticsData]);

  // Sort placed students
  const sortedPlacedStudents = useMemo(() => {
    if (!analyticsData) return [];

    return [...analyticsData.placedStudents].sort((a, b) => {
      let aVal, bVal;

      switch (placedSort.field) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'company':
          aVal = a.company.toLowerCase();
          bVal = b.company.toLowerCase();
          break;
        case 'ctc':
          aVal = typeof a.ctc === 'number' ? a.ctc : parseFloat(String(a.ctc).replace(/,/g, '')) || 0;
          bVal = typeof b.ctc === 'number' ? b.ctc : parseFloat(String(b.ctc).replace(/,/g, '')) || 0;
          break;
        case 'offersCount':
          aVal = a.offersCount;
          bVal = b.offersCount;
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return placedSort.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return placedSort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [analyticsData, placedSort]);

  // Sort unplaced students
  const sortedUnplacedStudents = useMemo(() => {
    if (!analyticsData) return [];

    return [...analyticsData.unplacedStudents].sort((a, b) => {
      let aVal, bVal;

      switch (unplacedSort.field) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'totalApps':
          aVal = a.totalApps;
          bVal = b.totalApps;
          break;
        case 'resumeRejects':
          aVal = a.resumeRejects;
          bVal = b.resumeRejects;
          break;
        case 'interviewRejects':
          aVal = a.interviewRejects;
          bVal = b.interviewRejects;
          break;
        default:
          return 0;
      }

      if (aVal < bVal) return unplacedSort.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return unplacedSort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [analyticsData, unplacedSort]);

  // Export to CSV
  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => `"${row[header]}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
  };

  // Filter data based on funnel stage
  const getFunnelStageData = (stage: string) => {
    if (!allCompaniesData || allCompaniesData.length === 0) return [];

    // Note: allCompaniesData is already filtered by date on the backend
    // No need to filter again on client side

    switch (stage) {
      case 'applications':
        // All application records (already filtered by backend)
        return allCompaniesData;

      case 'resumesShortlisted':
        // Records where screening status includes "shortlist" or has Round 1 data
        return allCompaniesData.filter(record => {
          const screening = (record.screeningStatus || record['Screening Status'] || '').toLowerCase();
          const round1 = record.round1 || record['Round 1'] || '';
          return screening.includes('shortlist') || round1 !== '';
        });

      case 'interviewsScheduled':
        // Records that have at least one interview round
        return allCompaniesData.filter(record => {
          return (record.round1 || record['Round 1']) ||
                 (record.round2 || record['Round 2']) ||
                 (record.round3 || record['Round 3']) ||
                 (record.round4 || record['Round 4']) ||
                 (record.round5 || record['Round 5']) ||
                 (record.round6 || record['Round 6']);
        });

      case 'offersMade':
        // Records where "Offered?" = "yes"
        return allCompaniesData.filter(record => {
          const offeredField = (record.offered || record['Offered?'] || '').toLowerCase();
          return offeredField === 'yes';
        });

      case 'offersAccepted':
        // Records where "Offered?" = "yes" AND "Accepted Status" = "yes"
        return allCompaniesData.filter(record => {
          const offeredField = (record.offered || record['Offered?'] || '').toLowerCase();
          const acceptedField = (record.acceptedStatus || record['Accepted Status'] || '').toLowerCase();
          return offeredField === 'yes' && acceptedField === 'yes';
        });

      default:
        return [];
    }
  };

  const togglePlacedSort = (field: string) => {
    setPlacedSort(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const toggleUnplacedSort = (field: string) => {
    setUnplacedSort(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  if (error) {
    return (
      <div className="p-6">
        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--error)20', borderColor: 'var(--error)' }}>
          <p style={{ color: 'var(--error)' }}>⚠️ {error}</p>
          <button
            onClick={loadAllData}
            className="mt-2 text-sm underline"
            style={{ color: 'var(--error)' }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6" style={{ backgroundColor: 'var(--background)' }}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            📊 Analytics
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Comprehensive placement analytics and insights
          </p>
        </div>
        <button
          onClick={loadAllData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: 'var(--primary)', color: 'white' }}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-6">
          <TabsSkeleton />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricSkeleton />
            <MetricSkeleton />
            <MetricSkeleton />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartSkeleton />
            <ChartSkeleton />
          </div>
          <TableSkeleton />
        </div>
      ) : (
        <>
          {/* Data Type Tabs */}
          <div className="mb-6">
        <div className="flex space-x-1 p-1 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setDataType(tab.id)}
              className="flex-1 px-4 py-3 rounded-md font-medium transition-all duration-200 flex items-center justify-center space-x-2"
              style={{
                backgroundColor: dataType === tab.id ? 'var(--primary)' : 'transparent',
                color: dataType === tab.id ? 'white' : 'var(--text-primary)',
              }}
            >
              <span>{tab.label}</span>
              <span
                className="px-2 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: dataType === tab.id ? 'rgba(255,255,255,0.2)' : 'var(--surface)',
                  color: dataType === tab.id ? 'white' : 'var(--text-secondary)'
                }}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* View Level Toggle */}
      <div className="mb-6">
        <div className="flex space-x-2 p-1 rounded-lg inline-flex" style={{ backgroundColor: 'var(--surface)' }}>
          <button
            onClick={() => {
              setViewLevel('student');
              setSelectedCompany('');
            }}
            className="px-6 py-2 rounded-md font-medium transition-all duration-200"
            style={{
              backgroundColor: viewLevel === 'student' ? 'var(--primary)' : 'transparent',
              color: viewLevel === 'student' ? 'white' : 'var(--text-primary)',
            }}
          >
            📊 Student Level
          </button>
          <button
            onClick={() => setViewLevel('company')}
            className="px-6 py-2 rounded-md font-medium transition-all duration-200"
            style={{
              backgroundColor: viewLevel === 'company' ? 'var(--primary)' : 'transparent',
              color: viewLevel === 'company' ? 'white' : 'var(--text-primary)',
            }}
          >
            🏢 Company Level
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              Company
            </label>
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg"
              style={{
                backgroundColor: 'var(--background)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)'
              }}
            >
              <option value="">All Companies</option>
              {uniqueCompanies.map(company => (
                <option key={company} value={company}>{company}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              Student
            </label>
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg"
              style={{
                backgroundColor: 'var(--background)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)'
              }}
            >
              <option value="">All Students</option>
              {uniqueStudents.map(student => (
                <option key={student} value={student}>{student}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg"
              style={{
                backgroundColor: 'var(--background)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)'
              }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg"
              style={{
                backgroundColor: 'var(--background)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)'
              }}
            />
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={loadFilteredData}
            className="px-4 py-2 rounded-lg"
            style={{ backgroundColor: 'var(--primary)', color: 'white' }}
          >
            Apply Filters
          </button>
          {(companyFilter || studentFilter || startDate || endDate) && (
            <button
              onClick={() => {
                setCompanyFilter('');
                setStudentFilter('');
                setStartDate('');
                setEndDate('');
                setTimeout(loadAllData, 100);
              }}
              className="px-4 py-2 rounded-lg"
              style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Company Level View */}
      {(viewLevel === 'company' && companyLevelStats) && (
        <div className="space-y-6">
          {/* Aggregate Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-3 mb-2">
                <Building2 className="w-6 h-6" style={{ color: 'var(--primary)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Total Companies</span>
              </div>
              <div className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{companyLevelStats.totalCompanies}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Active in {dataType === 'all' ? 'all categories' : dataType}</div>
            </div>

            <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-3 mb-2">
                <FileText className="w-6 h-6" style={{ color: 'var(--info)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Total Applications</span>
              </div>
              <div className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{companyLevelStats.totalApplicationsAll}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Across all companies</div>
            </div>

            <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-3 mb-2">
                <Users className="w-6 h-6" style={{ color: 'var(--success)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Unique Students</span>
              </div>
              <div className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{companyLevelStats.uniqueStudentsAll}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Who applied to companies</div>
            </div>

            <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-3 mb-2">
                <Award className="w-6 h-6" style={{ color: 'var(--warning)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Total Offers</span>
              </div>
              <div className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{companyLevelStats.offeredCount}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {companyLevelStats.totalApplicationsAll > 0 ? ((companyLevelStats.offeredCount / companyLevelStats.totalApplicationsAll) * 100).toFixed(1) : 0}% offer rate
              </div>
            </div>
          </div>

          {/* Role Tag Distribution */}
          <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
            <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
              📊 Applications by Role Tag (All Companies)
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from(companyLevelStats.roleTagDistribution.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([roleTag, count]) => (
                <div key={roleTag} className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>{roleTag}</div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>{count}</span>
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      ({((count / companyLevelStats.totalApplicationsAll) * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Companies by Applications */}
          <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
            <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
              🏆 Top Companies by Applications
            </h3>
            <div className="space-y-3">
              {Array.from(companyLevelStats.companyStats.entries())
                .sort((a, b) => b[1].applications - a[1].applications)
                .slice(0, 10)
                .map(([company, stats], idx) => (
                <div key={company} className="flex items-center justify-between p-4 rounded-lg"
                  style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="flex items-center gap-4">
                    <span className="text-2xl font-bold" style={{
                      color: idx === 0 ? 'var(--warning)' : idx === 1 ? 'var(--text-secondary)' : idx === 2 ? '#CD7F32' : 'var(--text-primary)'
                    }}>
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>{company}</div>
                      <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {stats.students.size} unique students
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>{stats.applications}</div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>applications</div>
                    {stats.offered > 0 && (
                      <div className="text-xs mt-1" style={{ color: 'var(--success)' }}>
                        {stats.offered} offers
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Company Selector for Detailed View */}
          <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
            <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
              🔍 Detailed Company Analysis
            </h2>
            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
              Select a specific company to view detailed student applications, role preferences, and application journey
            </p>
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="w-full px-4 py-3 rounded-lg text-lg"
              style={{
                backgroundColor: 'var(--background)',
                border: '2px solid var(--border)',
                color: 'var(--text-primary)'
              }}
            >
              <option value="">-- Select a Company for Details --</option>
              {allUniqueCompanies.map(company => (
                <option key={company} value={company}>{company}</option>
              ))}
            </select>
          </div>

          {/* Selected Company Details */}
          {selectedCompany && (
            <>
              {(() => {
                // Filter data for selected company
                const companyRecords = allCompaniesData.filter((record: any) =>
                  (record['Company Name'] || record.company) === selectedCompany
                );

                // Calculate stats
                const totalApplications = companyRecords.length;
                const uniqueStudents = new Set(companyRecords.map((r: any) => r['Student Email'] || r.email)).size;

                // Get role tags and count
                const roleTags = new Map<string, { total: number, applied: number }>();
                companyRecords.forEach((record: any) => {
                  const roleTag = record['Role Tag'] || record.roleTag || 'Other';
                  if (!roleTags.has(roleTag)) {
                    roleTags.set(roleTag, { total: 0, applied: 0 });
                  }
                  const stats = roleTags.get(roleTag)!;
                  stats.applied++;
                  roleTags.set(roleTag, stats);
                });

                return (
                  <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-3 mb-2">
                      <Building2 className="w-6 h-6" style={{ color: 'var(--primary)' }} />
                      <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Company</span>
                    </div>
                    <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{selectedCompany}</div>
                  </div>

                  <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="w-6 h-6" style={{ color: 'var(--info)' }} />
                      <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Total Applications</span>
                    </div>
                    <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{totalApplications}</div>
                  </div>

                  <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-3 mb-2">
                      <Users className="w-6 h-6" style={{ color: 'var(--success)' }} />
                      <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Unique Students</span>
                    </div>
                    <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{uniqueStudents}</div>
                  </div>

                  <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-3 mb-2">
                      <Briefcase className="w-6 h-6" style={{ color: 'var(--warning)' }} />
                      <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Role Categories</span>
                    </div>
                    <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{roleTags.size}</div>
                  </div>
                </div>

                {/* Applications by Role Tag */}
                <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                    📊 Applications by Role Tag
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from(roleTags.entries()).map(([roleTag, stats]) => (
                      <div key={roleTag} className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                        <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>{roleTag}</div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>{stats.applied}</span>
                          <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>applications</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Student Application Tracker */}
                <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                    📋 Student Application Tracker
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border)' }}>
                          <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Student Name</th>
                          <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Email</th>
                          <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Role Tag</th>
                          <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Status</th>
                          <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Applied Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {companyRecords.slice(0, 20).map((record: any, idx: number) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>
                              {record['Full Name'] || record.fullName || 'N/A'}
                            </td>
                            <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                              {record['Student Email'] || record.email || 'N/A'}
                            </td>
                            <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>
                              {record['Role Tag'] || record.roleTag || 'Other'}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{
                                backgroundColor:
                                  record['Offered?'] === 'Yes' ? 'var(--success)' :
                                  record['Application Status'] === 'Rejected' ? 'var(--error)' : 'var(--info)',
                                color: 'white'
                              }}>
                                {record['Offered?'] === 'Yes' ? 'Offered' :
                                 record['Application Status'] || 'In Progress'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                              {record['Applied Date'] || record.appliedDate || 'N/A'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {companyRecords.length > 20 && (
                      <div className="mt-4 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Showing 20 of {companyRecords.length} applications
                      </div>
                    )}
                  </div>
                </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {viewLevel === 'company' && allCompaniesData.length === 0 && (
        <div className="p-12 text-center rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
          <Building2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-secondary)', opacity: 0.5 }} />
          <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>
            Loading company data...
          </p>
        </div>
      )}

      {/* Student Level View */}
      {viewLevel === 'student' && analyticsData && (
        <>
          {/* Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-2">
                <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />
              </div>
              <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {analyticsData.totalStudents}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Total Students
              </div>
            </div>

            <div
              className="p-4 rounded-lg cursor-pointer hover:shadow-lg transition-all"
              style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}
              onClick={() => setSalaryBreakdownModalOpen(true)}
            >
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="w-5 h-5" style={{ color: 'var(--success)' }} />
              </div>
              <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {formatCTC(analyticsData.averageCTC)}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Avg Salary
              </div>
            </div>

            {/* Average % Hike Card */}
            <div
              className="p-4 rounded-lg cursor-pointer hover:shadow-lg transition-all"
              style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}
              onClick={() => hikeData && setHikeAnalysisModalOpen(true)}
            >
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-5 h-5" style={{ color: 'var(--success)' }} />
              </div>
              <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {hikeData ? `+${hikeData.avgHike}%` : 'N/A'}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Average Hike
              </div>
              {hikeData && (
                <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {hikeData.totalWithHikeData}/{hikeData.totalPlaced} students
                </div>
              )}
            </div>

            <div
              className="p-4 rounded-lg cursor-pointer hover:shadow-lg transition-all"
              style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}
              onClick={() => setInterviewConversionModalOpen(true)}
            >
              <div className="flex items-center justify-between mb-2">
                <Target className="w-5 h-5" style={{ color: 'var(--warning)' }} />
              </div>
              <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {analyticsData.interviewToHireRatio.toFixed(1)}%
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Interview:Hire Ratio
              </div>
            </div>

            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-2">
                <FileText className="w-5 h-5" style={{ color: 'var(--info)' }} />
              </div>
              <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {analyticsData.totalApplications}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Total Applications
              </div>
            </div>

            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-2">
                <UserCheck className="w-5 h-5" style={{ color: 'var(--primary)' }} />
              </div>
              <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {analyticsData.uniqueApplicants}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Unique Applicants
              </div>
            </div>

            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-2">
                <BarChart3 className="w-5 h-5" style={{ color: 'var(--success)' }} />
              </div>
              <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                {analyticsData.uniqueCompanies}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Companies
              </div>
            </div>

            {/* Monthly Metrics Cards */}
            {monthlyMetrics && (
              <>
                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <Calendar className="w-5 h-5" style={{ color: 'var(--warning)' }} />
                  </div>
                  <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                    {monthlyMetrics.interviewsScheduled}
                  </div>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Interviews Scheduled
                  </div>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <CheckCircle className="w-5 h-5" style={{ color: 'var(--success)' }} />
                  </div>
                  <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                    {monthlyMetrics.interviewsCompleted}
                  </div>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Interviews Completed
                  </div>
                  <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {monthlyMetrics.completionRate}% completion rate
                  </div>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <XCircle className="w-5 h-5" style={{ color: 'var(--error)' }} />
                  </div>
                  <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                    {monthlyMetrics.rejectedPostInterview}
                  </div>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Post-Interview Rejects
                  </div>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <Clock className="w-5 h-5" style={{ color: 'var(--info)' }} />
                  </div>
                  <div className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                    {monthlyMetrics.ongoingInterviews}
                  </div>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Ongoing Interviews
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Funnel Visualization */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                📊 Overall Placement Funnel
              </h2>
              <button
                onClick={() => setSectionsCollapsed({...sectionsCollapsed, funnel: !sectionsCollapsed.funnel})}
                className="p-2 hover:bg-opacity-20 hover:bg-gray-500 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                {sectionsCollapsed.funnel ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
              </button>
            </div>

            {!sectionsCollapsed.funnel && (
              <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                <div className="flex flex-col items-center space-y-4">
              {[
                { label: 'Applications', value: analyticsData.funnel.applications, percentage: '100%', icon: FileText, stageKey: 'applications' },
                { label: 'Shortlisted', value: analyticsData.funnel.shortlisted, percentage: funnelConversions?.appToShortlist + '%', icon: CheckCircle, stageKey: 'resumesShortlisted' },
                { label: 'Interviewed', value: analyticsData.funnel.interviewed, percentage: funnelConversions?.shortlistToInterview + '%', icon: Users, stageKey: 'interviewsScheduled' },
                { label: 'Offers Made', value: analyticsData.funnel.offered, percentage: funnelConversions?.interviewToOffer + '%', icon: Award, stageKey: 'offersMade' },
                { label: 'Accepted', value: analyticsData.funnel.accepted, percentage: funnelConversions?.offerToAccept + '%', icon: TrendingUp, stageKey: 'offersAccepted' }
              ].map((stage, index) => (
                <div key={stage.label} className="w-full max-w-2xl">
                  <div
                    className="p-4 rounded-lg transition-all cursor-pointer hover:shadow-lg"
                    style={{
                      backgroundColor: 'var(--background)',
                      border: '2px solid var(--primary)',
                      width: `${100 - index * 10}%`,
                      margin: '0 auto'
                    }}
                    onClick={() => {
                      setSelectedFunnelStage(stage.stageKey);
                      setFunnelStageModalOpen(true);
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <stage.icon className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {stage.label}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                          {stage.value}
                        </div>
                        <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          ({stage.percentage})
                        </div>
                      </div>
                    </div>
                  </div>
                  {index < 4 && (
                    <div className="flex justify-center my-2">
                      <ChevronDown className="w-6 h-6" style={{ color: 'var(--text-secondary)' }} />
                    </div>
                  )}
                </div>
              ))}
            </div>

                {funnelConversions && (
                  <div className="mt-6 p-4 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                    <div className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Conversion Rates:
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm" style={{ color: 'var(--text-primary)' }}>
                      <span>App→Shortlist: <strong>{funnelConversions.appToShortlist}%</strong></span>
                      <span>|</span>
                      <span>Shortlist→Interview: <strong>{funnelConversions.shortlistToInterview}%</strong></span>
                      <span>|</span>
                      <span>Interview→Offer: <strong>{funnelConversions.interviewToOffer}%</strong></span>
                      <span>|</span>
                      <span>Offer→Accept: <strong>{funnelConversions.offerToAccept}%</strong></span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Two Column Layout: Placed vs Unplaced */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                👥 Placed & Unplaced Students
              </h2>
              <button
                onClick={() => setSectionsCollapsed({...sectionsCollapsed, placement: !sectionsCollapsed.placement})}
                className="p-2 hover:bg-opacity-20 hover:bg-gray-500 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                {sectionsCollapsed.placement ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
              </button>
            </div>

            {!sectionsCollapsed.placement && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Offered/Placed Students */}
                <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                      ✅ Offered/Placed Students ({analyticsData.placedStudents.length})
                    </h3>
                <button
                  onClick={() => exportToCSV(analyticsData.placedStudents, 'placed-students')}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm"
                  style={{ backgroundColor: 'var(--primary)', color: 'white' }}
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)' }}>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => togglePlacedSort('name')}
                      >
                        <div className="flex items-center gap-1">
                          Name
                          {placedSort.field === 'name' && (
                            placedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => togglePlacedSort('company')}
                      >
                        <div className="flex items-center gap-1">
                          Company
                          {placedSort.field === 'company' && (
                            placedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => togglePlacedSort('ctc')}
                      >
                        <div className="flex items-center gap-1">
                          CTC
                          {placedSort.field === 'ctc' && (
                            placedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => togglePlacedSort('offersCount')}
                      >
                        <div className="flex items-center gap-1">
                          Offers
                          {placedSort.field === 'offersCount' && (
                            placedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        % Hike
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedPlacedStudents.slice(0, 10).map((student, index) => {
                      // Find hike data for this student
                      const studentHike = hikeData?.allHikes?.find(h => h.studentEmail === student.email);
                      const hikePercent = studentHike ? studentHike.hikePercent.toFixed(1) : 'N/A';

                      return (
                        <tr
                          key={index}
                          className="hover:bg-opacity-50 transition-colors"
                          style={{ borderBottom: '1px solid var(--border)' }}
                        >
                          <td
                            className="px-2 py-3 text-sm cursor-pointer hover:underline"
                            style={{ color: 'var(--primary)' }}
                            onClick={() => {
                              setSelectedStudentEmail(student.name);
                              setStudentFunnelModalOpen(true);
                            }}
                          >
                            {student.name}
                          </td>
                          <td className="px-2 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>
                            {student.company}
                          </td>
                          <td className="px-2 py-3 text-sm" style={{ color: 'var(--success)' }}>
                            <strong>{formatCTC(student.ctc)}</strong>
                          </td>
                          <td className="px-2 py-3 text-sm text-center" style={{ color: 'var(--text-primary)' }}>
                            {student.offersCount}
                          </td>
                          <td className="px-2 py-3 text-sm text-center" style={{
                            color: studentHike && studentHike.hikePercent > 0 ? 'var(--success)' :
                                   studentHike && studentHike.hikePercent < 0 ? 'var(--error)' : 'var(--text-secondary)'
                          }}>
                            {studentHike ? (
                              <strong>{studentHike.hikePercent > 0 ? '+' : ''}{hikePercent}%</strong>
                            ) : (
                              <span style={{ color: 'var(--text-secondary)' }}>N/A</span>
                            )}
                          </td>
                          <td className="px-2 py-3 text-sm text-center">
                            <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{
                              backgroundColor:
                                student.acceptanceStatus === 'Accepted' ? 'var(--success)' :
                                student.acceptanceStatus === 'Declined' ? 'var(--error)' : 'var(--warning)',
                              color: 'white'
                            }}>
                              {student.acceptanceStatus}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {sortedPlacedStudents.length > 10 && (
                  <div className="mt-4 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Showing 10 of {sortedPlacedStudents.length} students
                  </div>
                )}
              </div>
            </div>

            {/* Unplaced Students */}
            <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
              <div className="flex justify-between items-center mb-4">
                <h2
                  className="text-xl font-bold cursor-pointer hover:underline"
                  style={{ color: 'var(--text-primary)' }}
                  onClick={() => setUnplacedStudentModalOpen(true)}
                >
                  ⏳ Unplaced Students ({analyticsData.unplacedStudents.length})
                </h2>
                <button
                  onClick={() => exportToCSV(analyticsData.unplacedStudents, 'unplaced-students')}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm"
                  style={{ backgroundColor: 'var(--primary)', color: 'white' }}
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)' }}>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => toggleUnplacedSort('name')}
                      >
                        <div className="flex items-center gap-1">
                          Name
                          {unplacedSort.field === 'name' && (
                            unplacedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => toggleUnplacedSort('totalApps')}
                      >
                        <div className="flex items-center gap-1">
                          Apps
                          {unplacedSort.field === 'totalApps' && (
                            unplacedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => toggleUnplacedSort('resumeRejects')}
                      >
                        <div className="flex items-center gap-1">
                          CV Rej
                          {unplacedSort.field === 'resumeRejects' && (
                            unplacedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-2 py-3 text-left text-sm font-medium cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => toggleUnplacedSort('interviewRejects')}
                      >
                        <div className="flex items-center gap-1">
                          Int Rej
                          {unplacedSort.field === 'interviewRejects' && (
                            unplacedSort.direction === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedUnplacedStudents.slice(0, 10).map((student, index) => (
                      <tr
                        key={index}
                        className="hover:bg-opacity-50 transition-colors"
                        style={{ borderBottom: '1px solid var(--border)' }}
                      >
                        <td className="px-2 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>
                          {student.name}
                        </td>
                        <td className="px-2 py-3 text-sm text-center" style={{ color: 'var(--text-primary)' }}>
                          {student.totalApps}
                        </td>
                        <td className="px-2 py-3 text-sm text-center" style={{ color: 'var(--warning)' }}>
                          {student.resumeRejects}
                        </td>
                        <td className="px-2 py-3 text-sm text-center" style={{ color: 'var(--error)' }}>
                          {student.interviewRejects}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sortedUnplacedStudents.length > 10 && (
                  <div className="mt-4 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Showing 10 of {sortedUnplacedStudents.length} students
                  </div>
                )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Demand vs Supply Analysis */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                🎯 Role Preferences vs Opportunities
              </h2>
              <button
                onClick={() => setSectionsCollapsed({...sectionsCollapsed, demand: !sectionsCollapsed.demand})}
                className="p-2 hover:bg-opacity-20 hover:bg-gray-500 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                {sectionsCollapsed.demand ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
              </button>
            </div>

            {!sectionsCollapsed.demand && demandSupplyData && (
              <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Student Preferences */}
                <div>
                  <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>
                    Student Preferences
                  </h3>
                  <div className="space-y-3">
                    {demandSupplyData.comparison.slice(0, 8).map((item, index) => (
                      <div key={index}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            {item.role}
                          </span>
                          <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            {item.demandPercentage}% ({item.demandCount})
                          </span>
                        </div>
                        <div
                          className="h-6 rounded-full"
                          style={{ backgroundColor: 'var(--background)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${item.demandPercentage}%`,
                              backgroundColor: 'var(--primary)'
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Opportunities Available */}
                <div>
                  <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>
                    Opportunities Available
                  </h3>
                  <div className="space-y-3">
                    {demandSupplyData.comparison.slice(0, 8).map((item, index) => (
                      <div key={index}>
                        <div className="flex justify-between items-center mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                              {item.role}
                            </span>
                            {item.matchStatus === 'balanced' && (
                              <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--success)', color: 'white' }}>
                                🟢 Balanced
                              </span>
                            )}
                            {item.matchStatus === 'high-demand' && (
                              <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--error)', color: 'white' }}>
                                🔴 Low Supply
                              </span>
                            )}
                            {item.matchStatus === 'surplus' && (
                              <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--info)', color: 'white' }}>
                                🟡 Surplus
                              </span>
                            )}
                          </div>
                          <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            {item.supplyPercentage}% ({item.supplyCount})
                          </span>
                        </div>
                        <div
                          className="h-6 rounded-full"
                          style={{ backgroundColor: 'var(--background)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${item.supplyPercentage}%`,
                              backgroundColor: item.matchStatus === 'balanced' ? 'var(--success)' :
                                             item.matchStatus === 'high-demand' ? 'var(--error)' :
                                             'var(--info)'
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              </div>
            )}
          </div>

          {/* Additional Insights */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                💡 Additional Insights & Analytics
              </h2>
              <button
                onClick={() => setSectionsCollapsed({...sectionsCollapsed, insights: !sectionsCollapsed.insights})}
                className="p-2 hover:bg-opacity-20 hover:bg-gray-500 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                {sectionsCollapsed.insights ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
              </button>
            </div>

            {!sectionsCollapsed.insights && (

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Performing Companies */}
              {topCompanies && (
                <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Trophy className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    Top Performing Companies
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                        Best Offer Acceptance Rate
                      </h4>
                      {topCompanies.topByAcceptance.slice(0, 3).map((comp, idx) => (
                        <div key={idx} className="flex justify-between items-center py-1">
                          <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            {idx + 1}. {comp.company}
                          </span>
                          <span className="text-sm font-semibold" style={{ color: 'var(--success)' }}>
                            {comp.offerAcceptanceRate}%
                          </span>
                        </div>
                      ))}
                    </div>

                    <div>
                      <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                        Highest Average CTC
                      </h4>
                      {topCompanies.topByCTC.slice(0, 3).map((comp, idx) => (
                        <div key={idx} className="flex justify-between items-center py-1">
                          <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            {idx + 1}. {comp.company}
                          </span>
                          <span className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>
                            {formatCTC(comp.avgCTC)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Student Performance Distribution */}
              {studentDistribution && (
                <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <BarChart3 className="w-5 h-5" style={{ color: 'var(--info)' }} />
                    Student Performance Distribution
                  </h3>

                  <div className="space-y-3">
                    {studentDistribution.distribution.map((dist, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            {dist.range} applications
                          </span>
                          <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            {dist.successRate}% ({dist.successfulCount}/{dist.studentCount})
                          </span>
                        </div>
                        <div className="h-2 rounded-full" style={{ backgroundColor: 'var(--background)' }}>
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${dist.successRate}%`,
                              backgroundColor: parseFloat(dist.successRate) > 50 ? 'var(--success)' : 'var(--warning)'
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Timeline Analysis */}
              {timelineData && (
                <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Clock className="w-5 h-5" style={{ color: 'var(--warning)' }} />
                    Timeline Analysis
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <div className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
                        {timelineData.avgDaysToOffer} days
                      </div>
                      <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Average time to offer
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Fastest
                        </div>
                        <div className="text-lg font-bold" style={{ color: 'var(--success)' }}>
                          {timelineData.fastestDays} days
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {timelineData.fastestCompany}
                        </div>
                      </div>

                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Slowest
                        </div>
                        <div className="text-lg font-bold" style={{ color: 'var(--error)' }}>
                          {timelineData.slowestDays} days
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {timelineData.slowestCompany}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Role Preference Accuracy */}
              {rolePreference && (
                <div className="p-6 rounded-lg" style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Target className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    Role Preference Accuracy
                  </h3>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded" style={{ backgroundColor: 'var(--background)' }}>
                      <span style={{ color: 'var(--text-primary)' }}>Got 1st Preference</span>
                      <span className="font-bold" style={{ color: 'var(--success)' }}>
                        {rolePreference.gotPref1Percent}% ({rolePreference.gotPref1})
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded" style={{ backgroundColor: 'var(--background)' }}>
                      <span style={{ color: 'var(--text-primary)' }}>Got 2nd Preference</span>
                      <span className="font-bold" style={{ color: 'var(--info)' }}>
                        {rolePreference.gotPref2Percent}% ({rolePreference.gotPref2})
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded" style={{ backgroundColor: 'var(--background)' }}>
                      <span style={{ color: 'var(--text-primary)' }}>Got Neither</span>
                      <span className="font-bold" style={{ color: 'var(--warning)' }}>
                        {rolePreference.gotNeitherPercent}% ({rolePreference.gotNeither})
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            )}
          </div>
        </>
      )}

      {/* MODAL 1: Student Funnel Detail Modal */}
      {studentFunnelModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'var(--card-bg)' }}>
            <div className="sticky top-0 p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
              <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Student Placement Journey
              </h2>
              <button
                onClick={() => setStudentFunnelModalOpen(false)}
                className="p-2 hover:bg-opacity-50 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Student Selector Dropdown */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Select Student
                </label>
                <select
                  value={selectedStudentEmail || ''}
                  onChange={(e) => setSelectedStudentEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg text-base"
                  style={{
                    backgroundColor: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">Select a student...</option>
                  {uniqueStudents.map(student => (
                    <option key={student} value={student}>{student}</option>
                  ))}
                </select>
              </div>

              {selectedStudentEmail && analyticsData && (
                <>
                  {/* Student Info */}
                  <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                    <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                      {selectedStudentEmail}
                    </h3>
                  </div>

                  {/* Funnel Stages */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                      Placement Funnel Stages
                    </h3>

                    {/* Applications */}
                    <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Total Applications</span>
                        </div>
                        <span className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>
                          {analyticsData.unplacedStudents.find(s => s.name === selectedStudentEmail)?.applications ||
                           analyticsData.placedStudents.filter(s => s.name === selectedStudentEmail).length || 0}
                        </span>
                      </div>
                    </div>

                    {/* Resume Shortlisted */}
                    <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <UserCheck className="w-5 h-5" style={{ color: 'var(--info)' }} />
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Resumes Shortlisted</span>
                        </div>
                        <span className="text-2xl font-bold" style={{ color: 'var(--info)' }}>
                          {(() => {
                            const student = analyticsData.placedStudents.find(s => s.name === selectedStudentEmail);
                            return student ? 1 : 0;
                          })()}
                        </span>
                      </div>
                    </div>

                    {/* Interviews Scheduled */}
                    <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Calendar className="w-5 h-5" style={{ color: 'var(--warning)' }} />
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Interviews Scheduled</span>
                        </div>
                        <span className="text-2xl font-bold" style={{ color: 'var(--warning)' }}>
                          {(() => {
                            const student = analyticsData.placedStudents.find(s => s.name === selectedStudentEmail);
                            return student ? 1 : 0;
                          })()}
                        </span>
                      </div>
                    </div>

                    {/* Offers Made */}
                    <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Award className="w-5 h-5" style={{ color: 'var(--success)' }} />
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Offers Made</span>
                        </div>
                        <span className="text-2xl font-bold" style={{ color: 'var(--success)' }}>
                          {analyticsData.placedStudents.find(s => s.name === selectedStudentEmail)?.offersCount || 0}
                        </span>
                      </div>
                    </div>

                    {/* Offers Accepted */}
                    <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-5 h-5" style={{ color: 'var(--success)' }} />
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Offers Accepted</span>
                        </div>
                        <span className="text-2xl font-bold" style={{ color: 'var(--success)' }}>
                          {analyticsData.placedStudents.find(s => s.name === selectedStudentEmail) ? 1 : 0}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Salary Breakdown Modal */}
      {salaryBreakdownModalOpen && analyticsData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'var(--card-bg)' }}>
            <div className="sticky top-0 p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
              <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Salary Breakdown Analysis
              </h2>
              <button
                onClick={() => setSalaryBreakdownModalOpen(false)}
                className="p-2 hover:bg-opacity-50 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Company Filter Dropdown */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Filter by Company
                </label>
                <select
                  className="w-full px-4 py-3 rounded-lg text-base"
                  style={{
                    backgroundColor: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">All Companies</option>
                  {uniqueCompanies.map(company => (
                    <option key={company} value={company}>{company}</option>
                  ))}
                </select>
              </div>

              {/* Salary Statistics */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Average Salary</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--success)' }}>{analyticsData.avgSalary}</div>
                </div>
                <div className="p-4 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Median Salary</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--info)' }}>{analyticsData.medianSalary}</div>
                </div>
                <div className="p-4 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Total Placed</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>{analyticsData.totalPlaced}</div>
                </div>
              </div>

              {/* Salary Distribution Table */}
              <div>
                <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Salary Distribution</h3>
                <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border)' }}>
                  <table className="w-full">
                    <thead>
                      <tr style={{ backgroundColor: 'var(--background)' }}>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Company</th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Role</th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>CTC</th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analyticsData.placedStudents.slice(0, 20).map((student, idx) => (
                        <tr key={idx} style={{ borderTop: '1px solid var(--border)' }}>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>{student.company}</td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{student.role || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm font-semibold" style={{ color: 'var(--success)' }}>
                            {typeof student.ctc === 'number' ? `₹${student.ctc.toFixed(2)}L` : student.ctc}
                          </td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>1</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Funnel Stage Detail Modal */}
      {funnelStageModalOpen && analyticsData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'var(--card-bg)' }}>
            <div className="sticky top-0 p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
              <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Funnel Stage Details
              </h2>
              <button
                onClick={() => setFunnelStageModalOpen(false)}
                className="p-2 hover:bg-opacity-50 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Stage Selector Dropdown */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Select Funnel Stage
                </label>
                <select
                  value={selectedFunnelStage || ''}
                  onChange={(e) => setSelectedFunnelStage(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg text-base"
                  style={{
                    backgroundColor: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">Select a stage...</option>
                  <option value="applications">Total Applications</option>
                  <option value="resumesShortlisted">Resumes Shortlisted</option>
                  <option value="interviewsScheduled">Interviews Scheduled</option>
                  <option value="offersMade">Offers Made</option>
                  <option value="offersAccepted">Offers Accepted</option>
                </select>
              </div>

              {selectedFunnelStage && (() => {
                const stageData = getFunnelStageData(selectedFunnelStage);

                return (
                  <>
                    {/* Stage Metrics */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                        <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Current Stage Count</div>
                        <div className="text-3xl font-bold" style={{ color: 'var(--primary)' }}>
                          {stageData.length}
                        </div>
                      </div>
                      <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                        <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Conversion Rate</div>
                        <div className="text-3xl font-bold" style={{ color: 'var(--success)' }}>
                          {selectedFunnelStage === 'applications' && '100%'}
                          {selectedFunnelStage === 'resumesShortlisted' &&
                            `${((analyticsData.funnel.shortlisted / analyticsData.funnel.applications) * 100).toFixed(1)}%`}
                          {selectedFunnelStage === 'interviewsScheduled' &&
                            `${((analyticsData.funnel.interviewed / analyticsData.funnel.shortlisted) * 100).toFixed(1)}%`}
                          {selectedFunnelStage === 'offersMade' &&
                            `${((analyticsData.funnel.offered / analyticsData.funnel.interviewed) * 100).toFixed(1)}%`}
                          {selectedFunnelStage === 'offersAccepted' &&
                            `${((analyticsData.funnel.accepted / analyticsData.funnel.offered) * 100).toFixed(1)}%`}
                        </div>
                      </div>
                    </div>

                    {/* Export Button */}
                    <div className="flex justify-end">
                      <button
                        onClick={() => exportToCSV(stageData, `funnel-${selectedFunnelStage}`)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm"
                        style={{ backgroundColor: 'var(--primary)', color: 'white' }}
                      >
                        <Download className="w-4 h-4" />
                        Export to CSV
                      </button>
                    </div>

                    {/* Data Table */}
                    <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border)' }}>
                      <table className="w-full">
                        <thead>
                          <tr style={{ backgroundColor: 'var(--background)', borderBottom: '2px solid var(--border)' }}>
                            <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Student Name</th>
                            <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Company</th>
                            <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Role</th>
                            <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Role Tag</th>
                            <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Applied Date</th>
                            <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Screening Status</th>
                            {(selectedFunnelStage === 'offersMade' || selectedFunnelStage === 'offersAccepted') && (
                              <>
                                <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>CTC</th>
                                <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Accepted</th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {stageData.slice(0, 100).map((record: any, idx: number) => (
                            <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>
                                {record.student || record['Full Name'] || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>
                                {record.company || record['Company Name'] || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>
                                {record.role || record['Role'] || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                {record.type || record['Type'] || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm" style={{ color: 'var(--info)' }}>
                                {record.appliedDate || record['Applied.Timestamp'] || record['StartDateTime'] || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                {record.screeningStatus || record['Screening Status'] || 'N/A'}
                              </td>
                              {(selectedFunnelStage === 'offersMade' || selectedFunnelStage === 'offersAccepted') && (
                                <>
                                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--success)' }}>
                                    {formatCTC(record.ctc || record['Offered CTC'] || 0)}
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{
                                      backgroundColor: (record.acceptedStatus || record['Accepted Status'] || '').toLowerCase() === 'yes' ? 'var(--success)' : 'var(--warning)',
                                      color: 'white'
                                    }}>
                                      {(record.acceptedStatus || record['Accepted Status'] || '').toLowerCase() === 'yes' ? 'Yes' : 'Pending'}
                                    </span>
                                  </td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {stageData.length > 100 && (
                        <div className="p-4 text-center text-sm" style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--background)' }}>
                          Showing 100 of {stageData.length} records. Export to CSV to see all records.
                        </div>
                      )}
                      {stageData.length === 0 && (
                        <div className="p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                          No records found for this stage.
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Hike Analysis Modal */}
      {hikeAnalysisModalOpen && hikeData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg w-full max-w-5xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'var(--card-bg)' }}>
            <div className="sticky top-0 p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
              <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Pre-SSB to Post-SSB Hike Analysis
              </h2>
              <button
                onClick={() => setHikeAnalysisModalOpen(false)}
                className="p-2 hover:bg-opacity-50 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Company Filter Dropdown */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Filter by Company
                </label>
                <select
                  className="w-full px-4 py-3 rounded-lg text-base"
                  style={{
                    backgroundColor: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">All Companies</option>
                  {uniqueCompanies.map(company => (
                    <option key={company} value={company}>{company}</option>
                  ))}
                </select>
              </div>

              {/* Hike Statistics */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Average Hike</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--success)' }}>+{hikeData.avgHike}%</div>
                </div>
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Median Hike</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--info)' }}>+{hikeData.medianHike}%</div>
                </div>
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Students with Data</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--primary)' }}>
                    {hikeData.totalWithHikeData}/{hikeData.totalPlaced}
                  </div>
                </div>
              </div>

              {/* Top Hikes */}
              <div>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <Trophy className="w-5 h-5" style={{ color: 'var(--warning)' }} />
                  Top Salary Hikes
                </h3>
                <div className="space-y-3">
                  {hikeData.topHikes.slice(0, 5).map((hike, idx) => (
                    <div key={idx} className="p-4 rounded-lg flex items-center justify-between"
                      style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                      <div>
                        <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>{hike.studentName}</div>
                        <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {hike.company} - {hike.role}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold" style={{ color: 'var(--success)' }}>
                          +{hike.hikePercent.toFixed(1)}%
                        </div>
                        <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          ₹{hike.preSSBSalary}L → ₹{hike.postSSBSalary}L
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* All Hikes Table */}
              <div>
                <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>All Student Hikes</h3>
                <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border)' }}>
                  <table className="w-full">
                    <thead>
                      <tr style={{ backgroundColor: 'var(--background)' }}>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Student</th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Company</th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Pre-SSB CTC</th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Post-SSB CTC</th>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>% Hike</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hikeData.allHikes && hikeData.allHikes.map((hike, idx) => (
                        <tr key={idx} style={{ borderTop: '1px solid var(--border)' }}>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>{hike.studentName}</td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{hike.company}</td>
                          <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-primary)' }}>₹{hike.preSSBSalary}L</td>
                          <td className="px-4 py-3 text-sm font-semibold" style={{ color: 'var(--success)' }}>₹{hike.postSSBSalary}L</td>
                          <td className="px-4 py-3 text-sm font-bold" style={{
                            color: hike.hikePercent > 0 ? 'var(--success)' : hike.hikePercent < 0 ? 'var(--error)' : 'var(--text-secondary)'
                          }}>
                            {hike.hikePercent > 0 ? '+' : ''}{hike.hikePercent.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Interview Conversion Modal */}
      {interviewConversionModalOpen && analyticsData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'var(--card-bg)' }}>
            <div className="sticky top-0 p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
              <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Interview to Hire Conversion Analysis
              </h2>
              <button
                onClick={() => setInterviewConversionModalOpen(false)}
                className="p-2 hover:bg-opacity-50 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Company Filter Dropdown */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Filter by Company
                </label>
                <select
                  className="w-full px-4 py-3 rounded-lg text-base"
                  style={{
                    backgroundColor: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">All Companies</option>
                  {uniqueCompanies.map(company => (
                    <option key={company} value={company}>{company}</option>
                  ))}
                </select>
              </div>

              {/* Conversion Metrics */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Interviews Scheduled</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--info)' }}>
                    {analyticsData.funnel.interviewed}
                  </div>
                </div>
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Offers Made</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--success)' }}>
                    {analyticsData.funnel.offered}
                  </div>
                </div>
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Conversion Rate</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--primary)' }}>
                    {analyticsData.interviewConversionRate}
                  </div>
                </div>
              </div>

              {/* Funnel Visualization */}
              <div>
                <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Conversion Funnel</h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span style={{ color: 'var(--text-primary)' }}>Interviews Scheduled</span>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {analyticsData.funnel.interviewed}
                      </span>
                    </div>
                    <div className="h-3 rounded-full" style={{ backgroundColor: 'var(--background)' }}>
                      <div className="h-full rounded-full" style={{ width: '100%', backgroundColor: 'var(--info)' }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <span style={{ color: 'var(--text-primary)' }}>Offers Made</span>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {analyticsData.funnel.offered}
                      </span>
                    </div>
                    <div className="h-3 rounded-full" style={{ backgroundColor: 'var(--background)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(analyticsData.funnel.offered / analyticsData.funnel.interviewed * 100)}%`,
                          backgroundColor: 'var(--success)'
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <span style={{ color: 'var(--text-primary)' }}>Offers Accepted</span>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {analyticsData.funnel.accepted}
                      </span>
                    </div>
                    <div className="h-3 rounded-full" style={{ backgroundColor: 'var(--background)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(analyticsData.funnel.accepted / analyticsData.funnel.interviewed * 100)}%`,
                          backgroundColor: 'var(--primary)'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: Unplaced Student Detail Modal */}
      {unplacedStudentModalOpen && analyticsData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg w-full max-w-5xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'var(--card-bg)' }}>
            <div className="sticky top-0 p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border)' }}>
              <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Unplaced Students Detail
              </h2>
              <button
                onClick={() => setUnplacedStudentModalOpen(false)}
                className="p-2 hover:bg-opacity-50 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Student Filter Dropdown */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Filter by Student
                </label>
                <select
                  className="w-full px-4 py-3 rounded-lg text-base"
                  style={{
                    backgroundColor: 'var(--background)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="">All Unplaced Students</option>
                  {analyticsData.unplacedStudents.map(student => (
                    <option key={student.email} value={student.email}>{student.name}</option>
                  ))}
                </select>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Total Unplaced</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--error)' }}>
                    {analyticsData.unplacedStudents.length}
                  </div>
                </div>
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Avg Applications</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--info)' }}>
                    {(analyticsData.unplacedStudents.reduce((sum, s) => sum + (s.applications || 0), 0) /
                      analyticsData.unplacedStudents.length).toFixed(1)}
                  </div>
                </div>
                <div className="p-6 rounded-lg text-center" style={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)' }}>
                  <div className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>Avg Rejects</div>
                  <div className="text-3xl font-bold" style={{ color: 'var(--warning)' }}>
                    {(analyticsData.unplacedStudents.reduce((sum, s) => sum + (s.resumeRejects || 0) + (s.interviewRejects || 0), 0) /
                      analyticsData.unplacedStudents.length).toFixed(1)}
                  </div>
                </div>
              </div>

              {/* Unplaced Students Table */}
              <div>
                <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Detailed Breakdown</h3>
                <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border)' }}>
                  <table className="w-full">
                    <thead>
                      <tr style={{ backgroundColor: 'var(--background)' }}>
                        <th className="px-4 py-3 text-left text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Student Name</th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Applications</th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Resume Rejects</th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Interview Rejects</th>
                        <th className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analyticsData.unplacedStudents.map((student, idx) => (
                        <tr key={idx} style={{ borderTop: '1px solid var(--border)' }}>
                          <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                            {student.name}
                          </td>
                          <td className="px-4 py-3 text-sm text-center" style={{ color: 'var(--text-primary)' }}>
                            {student.applications || 0}
                          </td>
                          <td className="px-4 py-3 text-sm text-center" style={{ color: 'var(--error)' }}>
                            {student.resumeRejects || 0}
                          </td>
                          <td className="px-4 py-3 text-sm text-center" style={{ color: 'var(--error)' }}>
                            {student.interviewRejects || 0}
                          </td>
                          <td className="px-4 py-3 text-sm text-center">
                            <span className="px-3 py-1 rounded-full text-xs font-semibold"
                              style={{ backgroundColor: 'var(--error)', color: 'white' }}>
                              Unplaced
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
