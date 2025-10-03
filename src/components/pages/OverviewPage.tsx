import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Building2,
  Building,
  TrendingUp,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  BarChart3,
  Eye,
  Filter,
  Calendar,
  RefreshCw,
  Search,
  Download,
  Mail,
  MapPin,
  Trophy,
  FileSpreadsheet,
  Target,
  ArrowRight,
  DollarSign
} from 'lucide-react';
import placementService from '@/services/placementService';

interface MetricCard {
  id: string;
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
  trend?: string;
  description: string;
}

type DataType = 'all' | 'internship' | 'full-time';

// Skeleton loading components
const MetricSkeleton = () => (
  <div className="p-6 rounded-lg border animate-pulse" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
    <div className="flex items-center justify-between">
      <div>
        <div className="h-4 bg-gray-300 rounded w-24 mb-2"></div>
        <div className="h-8 bg-gray-300 rounded w-16"></div>
      </div>
      <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
    </div>
  </div>
);

const ChartSkeleton = () => (
  <div className="p-6 rounded-lg border animate-pulse" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
    <div className="h-6 bg-gray-300 rounded w-32 mb-4"></div>
    <div className="h-48 bg-gray-300 rounded"></div>
  </div>
);

const ActivitySkeleton = () => (
  <div className="p-6 rounded-lg border animate-pulse" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
    <div className="h-6 bg-gray-300 rounded w-32 mb-4"></div>
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
          <div className="flex-1">
            <div className="h-4 bg-gray-300 rounded w-3/4 mb-1"></div>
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
      <div
        key={i}
        className="px-6 py-3 rounded-md bg-gray-300 h-12 flex-1"
      ></div>
    ))}
  </div>
);

// Helper function to format timestamp to DD/MM/YYYY HH:MM:SS IST
const formatTimestamp = (timestamp: string): string => {
  try {
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds} IST`;
  } catch (error) {
    return timestamp;
  }
};

export default function OverviewPage() {
  const [activeTab, setActiveTab] = useState<DataType>('all');
  const [selectedMetric, setSelectedMetric] = useState<MetricCard | null>(null);
  const [overviewData, setOverviewData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Cache all data for instant switching
  const [cachedData, setCachedData] = useState<Record<DataType, any>>({
    'all': null,
    'internship': null,
    'full-time': null
  });

  const [tabCounts, setTabCounts] = useState<Record<DataType, number>>({
    'all': 0,
    'internship': 0,
    'full-time': 0
  });

  // Students modal state
  const [studentsData, setStudentsData] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Companies modal state
  const [companiesData, setCompaniesData] = useState<any[]>([]);
  const [companiesSearchTerm, setCompaniesSearchTerm] = useState('');
  const [selectedRoleTag, setSelectedRoleTag] = useState('');
  const [selectedOffersFilter, setSelectedOffersFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');

  // Offers modal state
  const [offersData, setOffersData] = useState<any[]>([]);
  const [offersSearchTerm, setOffersSearchTerm] = useState('');

  // In Progress modal state
  const [inProgressData, setInProgressData] = useState<any[]>([]);
  const [inProgressSearchTerm, setInProgressSearchTerm] = useState('');

  // Cache students data for each tab to avoid reloading
  const [cachedStudentsData, setCachedStudentsData] = useState<Record<DataType, any[]>>({
    'all': [],
    'internship': [],
    'full-time': []
  });

  // Cache companies data for each tab to avoid reloading
  const [cachedCompaniesData, setCachedCompaniesData] = useState<Record<DataType, any[]>>({
    'all': [],
    'internship': [],
    'full-time': []
  });

  // Cache offers data for each tab to avoid reloading
  const [cachedOffersData, setCachedOffersData] = useState<Record<DataType, any[]>>({
    'all': [],
    'internship': [],
    'full-time': []
  });

  // Cache in-progress data for each tab to avoid reloading
  const [cachedInProgressData, setCachedInProgressData] = useState<Record<DataType, any[]>>({
    'all': [],
    'internship': [],
    'full-time': []
  });

  // Company breakdown data for zero applications
  const [companyBreakdownData, setCompanyBreakdownData] = useState<Record<DataType, any>>({
    'all': null,
    'internship': null,
    'full-time': null
  });

  // Modal state for zero applications companies
  const [showZeroAppsModal, setShowZeroAppsModal] = useState(false);

  // Next steps awaited data
  const [nextStepsAwaitedData, setNextStepsAwaitedData] = useState<Record<DataType, any>>({
    'all': null,
    'internship': null,
    'full-time': null
  });

  // Modal state for next steps awaited
  const [showNextStepsModal, setShowNextStepsModal] = useState(false);

  // CTC analysis data
  const [ctcAnalysisData, setCtcAnalysisData] = useState<Record<DataType, any>>({
    'all': null,
    'internship': null,
    'full-time': null
  });

  // Modal state for CTC analysis
  const [showCTCModal, setShowCTCModal] = useState(false);

  // Student status distribution data
  const [studentStatusDistributionData, setStudentStatusDistributionData] = useState<Record<DataType, any>>({
    'all': null,
    'internship': null,
    'full-time': null
  });

  // Modal state for student status distribution
  const [showStudentStatusModal, setShowStudentStatusModal] = useState(false);
  const [selectedStatusCategory, setSelectedStatusCategory] = useState<string | null>(null);
  const [modalTabType, setModalTabType] = useState<DataType | null>(null); // Track which tab's data to show in modal
  const [expandedStudents, setExpandedStudents] = useState<Set<string>>(new Set());
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Recent Activity modal state
  const [showRecentActivityModal, setShowRecentActivityModal] = useState(false);
  const [recentActivitySearch, setRecentActivitySearch] = useState('');

  // Hover state for donut chart
  const [hoveredCategory, setHoveredCategory] = useState<any>(null);

  const tabs = [
    { id: 'internship' as DataType, label: 'Internship', count: tabCounts.internship },
    { id: 'all' as DataType, label: 'All Details', count: tabCounts.all },
    { id: 'full-time' as DataType, label: 'Full-Time', count: tabCounts['full-time'] }
  ];

  useEffect(() => {
    // Clear any existing data to ensure skeleton shows
    setOverviewData(null);
    setCachedData({
      'all': null,
      'internship': null,
      'full-time': null
    });
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      setDataReady(false);
      setError(null);
      console.log('🚀 Loading all data simultaneously (including student directories)...');

      // Load all datasets + student status distribution in parallel
      const results = await Promise.allSettled([
        placementService.getOverviewData('all'),
        placementService.getOverviewData('internship'),
        placementService.getOverviewData('full-time'),
        placementService.getFilteredData({ dataType: 'all' }),
        placementService.getFilteredData({ dataType: 'internship' }),
        placementService.getFilteredData({ dataType: 'full-time' }),
        placementService.getCompanyBreakdown('all'),
        placementService.getCompanyBreakdown('internship'),
        placementService.getCompanyBreakdown('full-time'),
        placementService.getNextStepsAwaited('all'),
        placementService.getNextStepsAwaited('internship'),
        placementService.getNextStepsAwaited('full-time'),
        placementService.getCTCAnalysis('all'),
        placementService.getCTCAnalysis('internship'),
        placementService.getCTCAnalysis('full-time'),
        placementService.getStudentStatusDistribution('all'),
        placementService.getStudentStatusDistribution('internship'),
        placementService.getStudentStatusDistribution('full-time')
      ]);

      const [allResult, internshipResult, fullTimeResult, allStudentsResult, internshipStudentsResult, fullTimeStudentsResult,
             allBreakdownResult, internshipBreakdownResult, fullTimeBreakdownResult,
             allNextStepsResult, internshipNextStepsResult, fullTimeNextStepsResult,
             allCTCResult, internshipCTCResult, fullTimeCTCResult,
             allStatusDistResult, internshipStatusDistResult, fullTimeStatusDistResult] = results;

      // Cache all the data
      const newCachedData: Record<DataType, any> = {
        'all': allResult.status === 'fulfilled' ? allResult.value : null,
        'internship': internshipResult.status === 'fulfilled' ? internshipResult.value : null,
        'full-time': fullTimeResult.status === 'fulfilled' ? fullTimeResult.value : null
      };

      setCachedData(newCachedData);

      // Process and cache student directory data for all tabs
      const newCachedStudentsData: Record<DataType, any[]> = {
        'all': allStudentsResult.status === 'fulfilled' ? processStudentsFromFilteredData(allStudentsResult.value, 'all') : [],
        'internship': internshipStudentsResult.status === 'fulfilled' ? processStudentsFromFilteredData(internshipStudentsResult.value, 'internship') : [],
        'full-time': fullTimeStudentsResult.status === 'fulfilled' ? processStudentsFromFilteredData(fullTimeStudentsResult.value, 'full-time') : []
      };

      setCachedStudentsData(newCachedStudentsData);

      // Process and cache companies directory data for all tabs
      console.log(`🔍 Processing companies data from filtered results...`);
      console.log(`🔍 All students result:`, allStudentsResult.status, allStudentsResult.value?.length);
      console.log(`🔍 Internship students result:`, internshipStudentsResult.status, internshipStudentsResult.value?.length);
      console.log(`🔍 Full-time students result:`, fullTimeStudentsResult.status, fullTimeStudentsResult.value?.length);

      const newCachedCompaniesData: Record<DataType, any[]> = {
        'all': allStudentsResult.status === 'fulfilled' ? processCompaniesFromFilteredData(allStudentsResult.value, 'all') : [],
        'internship': internshipStudentsResult.status === 'fulfilled' ? processCompaniesFromFilteredData(internshipStudentsResult.value, 'internship') : [],
        'full-time': fullTimeStudentsResult.status === 'fulfilled' ? processCompaniesFromFilteredData(fullTimeStudentsResult.value, 'full-time') : []
      };

      console.log(`🔍 Processed companies data:`, {
        all: newCachedCompaniesData.all.length,
        internship: newCachedCompaniesData.internship.length,
        'full-time': newCachedCompaniesData['full-time'].length
      });

      setCachedCompaniesData(newCachedCompaniesData);

      // Process and cache offers directory data for all tabs
      const newCachedOffersData: Record<DataType, any[]> = {
        'all': allStudentsResult.status === 'fulfilled' ? processOffersFromFilteredData(allStudentsResult.value, 'all') : [],
        'internship': internshipStudentsResult.status === 'fulfilled' ? processOffersFromFilteredData(internshipStudentsResult.value, 'internship') : [],
        'full-time': fullTimeStudentsResult.status === 'fulfilled' ? processOffersFromFilteredData(fullTimeStudentsResult.value, 'full-time') : []
      };

      setCachedOffersData(newCachedOffersData);

      // Process and cache in-progress directory data for all tabs
      const newCachedInProgressData: Record<DataType, any[]> = {
        'all': allStudentsResult.status === 'fulfilled' ? processInProgressFromFilteredData(allStudentsResult.value, 'all') : [],
        'internship': internshipStudentsResult.status === 'fulfilled' ? processInProgressFromFilteredData(internshipStudentsResult.value, 'internship') : [],
        'full-time': fullTimeStudentsResult.status === 'fulfilled' ? processInProgressFromFilteredData(fullTimeStudentsResult.value, 'full-time') : []
      };

      setCachedInProgressData(newCachedInProgressData);

      // Cache company breakdown data for all tabs
      const newCompanyBreakdownData: Record<DataType, any> = {
        'all': allBreakdownResult.status === 'fulfilled' ? allBreakdownResult.value : null,
        'internship': internshipBreakdownResult.status === 'fulfilled' ? internshipBreakdownResult.value : null,
        'full-time': fullTimeBreakdownResult.status === 'fulfilled' ? fullTimeBreakdownResult.value : null
      };

      setCompanyBreakdownData(newCompanyBreakdownData);

      // Cache next steps awaited data for all tabs
      const newNextStepsAwaitedData: Record<DataType, any> = {
        'all': allNextStepsResult.status === 'fulfilled' ? allNextStepsResult.value : null,
        'internship': internshipNextStepsResult.status === 'fulfilled' ? internshipNextStepsResult.value : null,
        'full-time': fullTimeNextStepsResult.status === 'fulfilled' ? fullTimeNextStepsResult.value : null
      };

      setNextStepsAwaitedData(newNextStepsAwaitedData);

      // Cache CTC analysis data for all tabs
      const newCTCAnalysisData: Record<DataType, any> = {
        'all': allCTCResult.status === 'fulfilled' ? allCTCResult.value : null,
        'internship': internshipCTCResult.status === 'fulfilled' ? internshipCTCResult.value : null,
        'full-time': fullTimeCTCResult.status === 'fulfilled' ? fullTimeCTCResult.value : null
      };

      setCtcAnalysisData(newCTCAnalysisData);

      // Cache student status distribution data for all tabs
      const newStudentStatusDistributionData: Record<DataType, any> = {
        'all': allStatusDistResult.status === 'fulfilled' ? allStatusDistResult.value : null,
        'internship': internshipStatusDistResult.status === 'fulfilled' ? internshipStatusDistResult.value : null,
        'full-time': fullTimeStatusDistResult.status === 'fulfilled' ? fullTimeStatusDistResult.value : null
      };

      setStudentStatusDistributionData(newStudentStatusDistributionData);

      // Set tab counts from cached data
      setTabCounts({
        'all': newCachedData.all?.totalRecords || 0,
        'internship': newCachedData.internship?.totalRecords || 0,
        'full-time': newCachedData['full-time']?.totalRecords || 0
      });

      console.log('All data loaded successfully:', {
        all: newCachedData.all?.totalRecords || 0,
        internship: newCachedData.internship?.totalRecords || 0,
        fullTime: newCachedData['full-time']?.totalRecords || 0
      });

      // Set initial overview data to the active tab and mark as ready simultaneously
      setOverviewData(newCachedData[activeTab]);

      // Set initial companies, students, offers, and in-progress data for the active tab
      setCompaniesData(newCachedCompaniesData[activeTab] || []);
      setStudentsData(newCachedStudentsData[activeTab] || []);
      setOffersData(newCachedOffersData[activeTab] || []);
      setInProgressData(newCachedInProgressData[activeTab] || []);

      console.log(`📊 Initial counts for ${activeTab}:`, {
        backendCompanies: newCachedData[activeTab]?.metrics?.uniqueCompanies || 0,
        frontendCompanyRoleCombinations: newCachedCompaniesData[activeTab]?.length || 0,
        students: newCachedStudentsData[activeTab]?.length || 0,
        offers: newCachedOffersData[activeTab]?.length || 0,
        inProgress: newCachedInProgressData[activeTab]?.length || 0
      });

      setDataReady(true);
      setLoading(false);

      console.log('✅ Data is now ready for interactions');

    } catch (err) {
      console.error('Failed to load all data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setLoading(true); // This ensures skeleton shows during refresh
    await loadAllData();
    setRefreshing(false);
  };

  const handleTabChange = (tabId: DataType) => {
    // Only allow tab changes when data is ready
    if (!dataReady || tabId === activeTab) return;

    setActiveTab(tabId);

    // Instant switch using cached data
    if (cachedData[tabId]) {
      console.log(`Switching to ${tabId} tab with cached data`);
      setOverviewData(cachedData[tabId]);

      // Always update companies and offers data when switching tabs (needed for accurate count)
      if (cachedCompaniesData[tabId]) {
        console.log(`Updating companies data for ${tabId} tab: ${cachedCompaniesData[tabId].length} combinations`);
        setCompaniesData(cachedCompaniesData[tabId]);
      }

      if (cachedOffersData[tabId]) {
        console.log(`Updating offers data for ${tabId} tab: ${cachedOffersData[tabId].length} offers`);
        setOffersData(cachedOffersData[tabId]);
      }

      if (cachedInProgressData[tabId]) {
        console.log(`Updating in-progress data for ${tabId} tab: ${cachedInProgressData[tabId].length} applications`);
        setInProgressData(cachedInProgressData[tabId]);
      }

      // Also update modal data if modals are open
      if (selectedMetric?.id === 'total-students' && cachedStudentsData[tabId]) {
        console.log(`Updating student data for ${tabId} tab`);
        setStudentsData(cachedStudentsData[tabId]);
      }
    } else {
      console.log(`No cached data for ${tabId}, loading...`);
      // Fallback: load data if not cached
      loadDataForTab(tabId);
    }
  };

  const loadDataForTab = async (tabId: DataType) => {
    try {
      setError(null);
      console.log(`Loading data for tab: ${tabId}`);

      const data = await placementService.getOverviewData(tabId);

      // Update cached data
      setCachedData(prev => ({ ...prev, [tabId]: data }));

      // Update tab counts
      setTabCounts(prev => ({ ...prev, [tabId]: data.totalRecords || 0 }));

      // Set overview data if this is still the active tab
      if (tabId === activeTab) {
        setOverviewData(data);
      }

      console.log(`Data loaded for ${tabId}:`, data.totalRecords);
    } catch (err) {
      console.error(`Failed to load data for ${tabId}:`, err);
      if (!(err instanceof Error && err.message === 'Request cancelled')) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      }
    }
  };

  const getMetricCards = (): MetricCard[] => {
    if (!overviewData?.metrics) {
      return [
        { id: 'total-applications', title: 'Total Applications', value: '...', icon: Users, color: 'var(--primary)', description: 'Loading...' },
        { id: 'unique-companies', title: 'Unique Companies', value: '...', icon: Building2, color: 'var(--golden-poppy)', description: 'Loading...' },
        { id: 'offered', title: 'Offered', value: '...', icon: CheckCircle, color: 'var(--success)', description: 'Loading...' },
        { id: 'in-progress', title: 'In Progress', value: '...', icon: Clock, color: 'var(--warning)', description: 'Loading...' },
        { id: 'zero-applications', title: 'Zero Applications', value: '...', icon: Target, color: 'var(--accent)', description: 'Loading...' },
        { id: 'next-steps-awaited', title: 'Next Steps Awaited', value: '...', icon: ArrowRight, color: 'var(--warning)', description: 'Loading...' },
        { id: 'average-ctc', title: 'Average CTC', value: '...', icon: DollarSign, color: 'var(--success)', description: 'Loading...' },
        { id: 'avg-response-time', title: 'Avg Response Time', value: '...', icon: BarChart3, color: 'var(--info)', description: 'Loading...' }
      ];
    }

    const metrics = overviewData.metrics;

    return [
      {
        id: 'total-students',
        title: 'Total Students',
        value: metrics.totalStudents?.toString() || '0',
        icon: Users,
        color: 'var(--primary)',
        trend: metrics.trends?.totalStudentsTrend || '+0%',
        description: 'Unique students active in the placement cycle'
      },
      {
        id: 'unique-companies',
        title: 'Unique Companies',
        value: companiesData.length.toString() || metrics.uniqueCompanies?.toString() || '0',
        icon: Building2,
        color: 'var(--golden-poppy)',
        trend: metrics.trends?.uniqueCompaniesTrend || '+0%',
        description: 'Unique company-role combinations available'
      },
      {
        id: 'offered',
        title: 'Offered',
        value: metrics.offered?.toString() || '0',
        icon: CheckCircle,
        color: 'var(--success)',
        trend: metrics.trends?.offeredTrend || '+0%',
        description: 'Students who have received job offers'
      },
      {
        id: 'in-progress',
        title: 'In Progress',
        value: (cachedInProgressData[activeTab]?.length || 0).toString(),
        icon: Clock,
        color: 'var(--warning)',
        trend: metrics.trends?.inProgressTrend || '+0%',
        description: 'Applications currently being processed by companies'
      },
      {
        id: 'zero-applications',
        title: 'Zero Applications',
        value: companyBreakdownData[activeTab]?.companiesWithZeroApplications?.toString() || '0',
        icon: Target,
        color: 'var(--accent)',
        trend: `${companyBreakdownData[activeTab]?.opportunitiesWithZeroApplications || 0} opportunities`,
        description: 'Companies with no applications yet - untapped opportunities'
      },
      {
        id: 'next-steps-awaited',
        title: 'Next Steps Awaited',
        value: nextStepsAwaitedData[activeTab]?.count?.toString() || '0',
        icon: ArrowRight,
        color: 'var(--warning)',
        trend: 'Ready for action',
        description: 'Applications where companies have shared applicant lists and are awaiting next steps'
      },
      {
        id: 'average-ctc',
        title: 'Average CTC',
        value: ctcAnalysisData[activeTab]?.averageCTC || '₹0L',
        icon: DollarSign,
        color: 'var(--success)',
        trend: `${ctcAnalysisData[activeTab]?.acceptedOffersCount || 0} accepted offers`,
        description: activeTab === 'internship'
          ? 'Average compensation for accepted internship offers'
          : activeTab === 'full-time'
          ? 'Average compensation for accepted full-time offers'
          : 'Average compensation for all accepted offers'
      }
    ];
  };

  const metricCards = getMetricCards();

  // Debug logging
  console.log('🔍 OverviewPage render:', { loading, dataReady, hasOverviewData: !!overviewData });

  // Process filtered data into student directory format
  const processStudentsFromFilteredData = (response: any[], tabType: DataType) => {
    console.log(`📋 Processing ${response.length} records for ${tabType} students directory...`);

    // Process data to create student directory with detailed metrics
    const studentMap = new Map();

    response.forEach((record: any) => {
      const email = record.email;
      if (!email) return;

      if (!studentMap.has(email)) {
        // Get name with fallback logic: Full Name -> email prefix
        const name = record.student || (email.includes('@') ? email.split('@')[0] : email);

        studentMap.set(email, {
          name: name,
          email: email,
          batch: record.batch || 'N/A',
          applications: 0,
          interviews: 0,
          offers: 0,
          companies: new Set(),
          status: 'Not Started',
          statusPriority: 8,
          records: [] // Store all records for detailed status calculation
        });
      }

      const student = studentMap.get(email);
      student.records.push(record);
      student.companies.add(record.company);

      // Count applications (only where Applied = "Yes")
      if (record.applied === 'Yes' || record.applied === true || record.applied === 'yes') {
        student.applications++;
      }

      // Count interviews (if Round 2+ columns have data)
      const hasInterview = record.round2 || record.round3 || record.round4 || record.round5 || record.round6;
      if (hasInterview) {
        student.interviews++;
      }

      // Count offers (where Offered? = "Yes")
      if (record.offered === 'Yes' || record.offered === true || record.offered === 'yes') {
        student.offers++;
      }
    });

    // Calculate status for each student using priority logic
    const students = Array.from(studentMap.values()).map(student => {
      const status = calculateStudentStatus(student.records, tabType);
      return {
        ...student,
        companies: Array.from(student.companies),
        status: status.label,
        statusColor: status.color,
        statusPriority: status.priority
      };
    });

    // Sort by status priority, then by name
    students.sort((a, b) => {
      if (a.statusPriority !== b.statusPriority) {
        return a.statusPriority - b.statusPriority;
      }
      return a.name.localeCompare(b.name);
    });

    console.log(`✅ Processed ${students.length} unique students for ${tabType} directory`);
    return students;
  };

  // Process filtered data into companies directory format (unique company-role combinations)
  const processCompaniesFromFilteredData = (response: any[], tabType: DataType) => {
    console.log(`📋 Processing ${response.length} records for ${tabType} companies directory...`);
    console.log(`📋 Sample first record:`, response[0]);

    if (response.length === 0) {
      console.log(`❌ No data to process for ${tabType} companies`);
      return [];
    }

    // Process data to create company-role combinations with detailed metrics
    const companyRoleMap = new Map();

    response.forEach((record: any) => {
      const company = record.company;
      const role = record.role;

      // Log any records with missing company or role for debugging
      if (!company || !role) {
        console.log('Skipping record with missing company/role:', {
          student: record.student,
          company: record.company,
          role: record.role
        });
        return;
      }

      // Create unique key for company-role combination
      const companyRoleKey = `${company}|${role}`;

      if (!companyRoleMap.has(companyRoleKey)) {
        companyRoleMap.set(companyRoleKey, {
          company: company,
          role: role,
          type: record.type || 'Unknown',
          roleTag: record._rawRecord?.['Role Tag'] || record.roleTag || 'N/A',
          applications: 0,
          offers: 0,
          conversion: 0,
          status: 'Unknown',
          initialCTC: record._rawRecord?.['Initial CTC'] || '',
          endDateTime: record._rawRecord?.EndDateTime || '',
          jobDetails: record._rawRecord?.['Job Details'] || '',
          source: record._rawRecord?.Source || '',
          records: [] // Store all records for this company-role
        });
      }

      const companyRole = companyRoleMap.get(companyRoleKey);
      companyRole.records.push(record);

      // Count applications (only where Applied = "Yes")
      if (record.applied === 'Yes' || record.applied === true || record.applied === 'yes') {
        companyRole.applications++;
      }

      // Count offers (where Offered? = "Yes")
      if (record.offered === 'Yes' || record.offered === true || record.offered === 'yes') {
        companyRole.offers++;
      }

      // Get status from Company.Status or calculate from EndDateTime
      if (record._rawRecord?.['Company.Status']) {
        companyRole.status = record._rawRecord['Company.Status'];
      } else if (record._rawRecord?.EndDateTime) {
        companyRole.status = calculateCompanyStatus(record._rawRecord.EndDateTime);
      }
    });

    console.log(`📋 Found ${companyRoleMap.size} unique company-role combinations from ${response.length} records`);

    // Calculate conversion rates and finalize data
    const companies = Array.from(companyRoleMap.values()).map(company => {
      company.conversion = company.applications > 0 ?
        Math.round((company.offers / company.applications) * 1000) / 10 : // 1 decimal place
        0;

      return {
        ...company,
        conversionDisplay: `${company.conversion}%`
      };
    });

    // Sort by company name, then by role
    companies.sort((a, b) => {
      if (a.company !== b.company) {
        return a.company.localeCompare(b.company);
      }
      return a.role.localeCompare(b.role);
    });

    console.log(`✅ Processed ${companies.length} unique company-role combinations for ${tabType} directory`);
    return companies;
  };

  // Process filtered data into offers directory format (where Offered? = Yes)
  const processOffersFromFilteredData = (response: any[], tabType: DataType) => {
    console.log(`💼 Processing ${response.length} records for ${tabType} offers directory...`);

    // Filter only records where Offered? = "Yes"
    const offeredRecords = response.filter(record => {
      const offered = record.offered || record._rawRecord?.['Offered?'] || '';
      return offered === 'Yes' || offered === 'yes' || offered === true;
    });

    console.log(`💼 Found ${offeredRecords.length} offers from ${response.length} total records`);

    // Process each offer record
    const offers = offeredRecords.map((record: any) => {
      const studentName = record._rawRecord?.['Full Name'] || record.student || 'Unknown Student';
      const studentEmail = record.email || record._rawRecord?.['Student Email'] || '';
      const company = record.company || record._rawRecord?.['Company Name'] || 'Unknown Company';
      const role = record.role || record._rawRecord?.['Role'] || 'Unknown Role';
      const offeredCTC = record._rawRecord?.['Offered CTC'] || 'N/A';
      const acceptedStatus = record._rawRecord?.['Accepted Status'] || '';
      const startDate = record._rawRecord?.['Start Date'] || 'N/A';
      const offerLetterLink = record._rawRecord?.['Offer Letter Link'] || '';

      // Determine acceptance status with color
      let acceptanceStatus = 'Pending';
      let statusColor = 'var(--warning)'; // Yellow for pending

      if (acceptedStatus === 'Yes' || acceptedStatus === 'yes') {
        acceptanceStatus = 'Accepted';
        statusColor = 'var(--success)'; // Green for accepted
      } else if (acceptedStatus === 'No' || acceptedStatus === 'no') {
        acceptanceStatus = 'Declined';
        statusColor = 'var(--error)'; // Red for declined
      }

      return {
        studentName,
        studentEmail,
        company,
        role,
        offeredCTC,
        acceptanceStatus,
        statusColor,
        startDate,
        offerLetterLink: offerLetterLink ? offerLetterLink : null,
        type: record.type || 'Unknown',
        roleTag: record._rawRecord?.['Role Tag'] || record.roleTag || 'N/A',
        companyStatus: record._rawRecord?.['Company.Status'] || 'Unknown',
        _rawRecord: record._rawRecord
      };
    });

    // Sort by student name, then by company
    offers.sort((a, b) => {
      if (a.studentName !== b.studentName) {
        return a.studentName.localeCompare(b.studentName);
      }
      return a.company.localeCompare(b.company);
    });

    console.log(`✅ Processed ${offers.length} offers for ${tabType} directory`);
    return offers;
  };

  // Process filtered data into in-progress directory format (where Screening Status indicates ongoing processes)
  const processInProgressFromFilteredData = (response: any[], tabType: DataType) => {
    console.log(`⏳ Processing ${response.length} records for ${tabType} in-progress directory...`);

    // Filter records with in-progress screening status
    const inProgressRecords = response.filter(record => {
      const screeningStatus = record.screeningStatus || record._rawRecord?.['Screening Status'] || '';

      // Check for "Open - Round N" only
      const isRoundOpen = /^Open - Round \d+$/i.test(screeningStatus);

      return isRoundOpen;
    });

    console.log(`⏳ Found ${inProgressRecords.length} in-progress applications from ${response.length} total records`);

    // Process each in-progress record
    const inProgressApps = inProgressRecords.map((record: any) => {
      const studentName = record._rawRecord?.['Full Name'] || record.student || 'Unknown Student';
      const studentEmail = record.email || record._rawRecord?.['Student Email'] || '';
      const company = record.company || record._rawRecord?.['Company Name'] || 'Unknown Company';
      const role = record.role || record._rawRecord?.['Role'] || 'Unknown Role';
      const screeningStatus = record.screeningStatus || record._rawRecord?.['Screening Status'] || 'Unknown Status';

      // Determine status color based on screening status
      let statusColor = 'var(--info)'; // Default blue for in-progress

      if (screeningStatus === 'Applicant list shared, next steps awaited') {
        statusColor = 'var(--warning)'; // Yellow for awaiting
      } else if (/^Open - Round \d+$/i.test(screeningStatus)) {
        statusColor = 'var(--info)'; // Blue for active rounds
      }

      return {
        studentName,
        studentEmail,
        company,
        role,
        screeningStatus,
        statusColor,
        type: record.type || 'Unknown',
        roleTag: record._rawRecord?.['Role Tag'] || record.roleTag || 'N/A',
        companyStatus: record._rawRecord?.['Company.Status'] || 'Unknown',
        _rawRecord: record._rawRecord
      };
    });

    // Sort by student name, then by company
    inProgressApps.sort((a, b) => {
      if (a.studentName !== b.studentName) {
        return a.studentName.localeCompare(b.studentName);
      }
      return a.company.localeCompare(b.company);
    });

    console.log(`✅ Processed ${inProgressApps.length} in-progress applications for ${tabType} directory`);
    return inProgressApps;
  };

  // Calculate company status from EndDateTime
  const calculateCompanyStatus = (endDateTime: string) => {
    try {
      if (!endDateTime) return 'Unknown';

      // Parse DD/MM/YYYY HH:MM:SS format
      const [datePart] = endDateTime.split(' ');
      const [day, month, year] = datePart.split('/');
      const endDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time for date comparison

      return endDate > today ? 'Active' : 'Closed';
    } catch (error) {
      return 'Unknown';
    }
  };

  // Calculate student status based on priority logic from specification
  const calculateStudentStatus = (records: any[], tabType: string) => {
    // Priority 1: Check for Accepted Offers
    const acceptedOffers = records.filter(r =>
      (r.offered === 'Yes' || r.offered === true) &&
      (r.acceptedStatus === 'Yes' || r.acceptedStatus === true)
    );

    if (acceptedOffers.length > 0) {
      const hasInternship = acceptedOffers.some(r => r.type?.toLowerCase().includes('internship'));
      const hasFullTime = acceptedOffers.some(r => r.type?.toLowerCase().includes('full-time') || r.type?.toLowerCase().includes('fte'));

      if (hasInternship && hasFullTime) {
        return { label: 'Placed (Both)', color: 'var(--success)', priority: 1 };
      } else if (hasInternship) {
        return { label: 'Placed (Internship)', color: 'var(--success)', priority: 1 };
      } else if (hasFullTime) {
        return { label: 'Placed (Full-Time)', color: 'var(--success)', priority: 1 };
      }
    }

    // Priority 2: Check for Pending Offers
    const pendingOffers = records.filter(r =>
      (r.offered === 'Yes' || r.offered === true) &&
      (!r.acceptedStatus || r.acceptedStatus === '')
    );

    if (pendingOffers.length > 0) {
      return { label: 'Offer Pending', color: 'var(--warning)', priority: 2 };
    }

    // Priority 3: Check for Declined Offers
    const allOffersDeclined = records.filter(r => r.offered === 'Yes' || r.offered === true)
      .every(r => r.acceptedStatus === 'No' || r.acceptedStatus === false);

    if (allOffersDeclined && records.some(r => r.offered === 'Yes' || r.offered === true)) {
      return { label: 'Offer Declined', color: 'var(--error)', priority: 3 };
    }

    // Priority 4: Check for Active Interviews
    const hasActiveInterview = records.some(r =>
      r.screeningStatus && r.screeningStatus.toLowerCase().includes('open - round')
    );

    if (hasActiveInterview) {
      return { label: 'Interviewing', color: 'var(--info)', priority: 4 };
    }

    // Priority 5: Check for Awaiting Shortlist
    const allAwaitingShortlist = records.every(r =>
      r.screeningStatus === 'Applicant list shared, next steps awaited'
    );

    if (allAwaitingShortlist && records.length > 0) {
      return { label: 'Awaiting Shortlist', color: 'var(--info-light)', priority: 5 };
    }

    // Priority 6: Check for Process Closure
    const allClosed = records.every(r =>
      r.screeningStatus && (
        r.screeningStatus.toLowerCase().includes('closed') ||
        r.screeningStatus.toLowerCase().includes('position on hold')
      )
    );

    if (allClosed && records.length > 0) {
      return { label: 'Currently No Ongoing Process', color: 'var(--text-secondary)', priority: 6 };
    }

    // Priority 7: Default Active Application
    const hasActiveApplications = records.some(r => r.applied === 'Yes' || r.applied === true);

    if (hasActiveApplications) {
      return { label: 'Applied', color: 'var(--text-secondary)', priority: 7 };
    }

    // Priority 8: No Activity
    return { label: 'Not Started', color: 'var(--text-muted)', priority: 8 };
  };

  // Simplified status calculation from recent activity data
  const calculateStudentStatusFromActivities = (activities: any[]) => {
    // Look for the most recent/relevant status from activities
    const statusKeywords = activities.map(a => a.status?.toLowerCase() || '');

    // Priority 1: Placed statuses
    if (statusKeywords.some(s => s.includes('placed'))) {
      return { label: 'Placed', color: 'var(--success)', priority: 1 };
    }

    // Priority 2: Offer related
    if (statusKeywords.some(s => s.includes('offer'))) {
      return { label: 'Offer Pending', color: 'var(--warning)', priority: 2 };
    }

    // Priority 3: Interview related
    if (statusKeywords.some(s => s.includes('interview') || s.includes('inprogress'))) {
      return { label: 'Interviewing', color: 'var(--info)', priority: 4 };
    }

    // Priority 4: Applied status
    if (statusKeywords.some(s => s.includes('applied'))) {
      return { label: 'Applied', color: 'var(--text-secondary)', priority: 7 };
    }

    // Default
    return { label: 'Not Started', color: 'var(--text-muted)', priority: 8 };
  };

  const handleMetricClick = (metric: MetricCard) => {
    // Only allow clicks when data is ready
    if (!dataReady) return;

    // If it's the Zero Applications card, show the modal with companies list
    if (metric.id === 'zero-applications') {
      console.log(`📋 Opening zero applications modal for ${activeTab}`);
      setShowZeroAppsModal(true);
      return; // Exit early to prevent generic modal from opening
    }

    // If it's the Next Steps Awaited card, show the modal with applications list
    if (metric.id === 'next-steps-awaited') {
      console.log(`📋 Opening next steps awaited modal for ${activeTab}`);
      setShowNextStepsModal(true);
      return; // Exit early to prevent generic modal from opening
    }

    // If it's the Average CTC card, show the CTC analysis modal
    if (metric.id === 'average-ctc') {
      console.log(`📋 Opening CTC analysis modal for ${activeTab}`);
      setShowCTCModal(true);
      return; // Exit early to prevent generic modal from opening
    }

    setSelectedMetric(metric);

    // If it's the Total Students card, use cached student data (instant load!)
    if (metric.id === 'total-students') {
      const cachedStudents = cachedStudentsData[activeTab];
      if (cachedStudents && cachedStudents.length > 0) {
        console.log(`📋 Using cached student data for ${activeTab}: ${cachedStudents.length} students`);
        setStudentsData(cachedStudents);
      } else {
        console.log(`📋 No cached student data available for ${activeTab}`);
        setStudentsData([]);
      }
    }

    // If it's the Unique Companies card, use cached companies data (instant load!)
    if (metric.id === 'unique-companies') {
      const cachedCompanies = cachedCompaniesData[activeTab];
      console.log(`🔍 Debug Companies Modal - Active Tab: ${activeTab}`);
      console.log(`🔍 Debug Companies Modal - Cached Companies:`, cachedCompanies);
      console.log(`🔍 Debug Companies Modal - All Cached Data:`, cachedCompaniesData);

      if (cachedCompanies && cachedCompanies.length > 0) {
        console.log(`📋 Using cached companies data for ${activeTab}: ${cachedCompanies.length} company-role combinations`);
        setCompaniesData(cachedCompanies);
      } else {
        console.log(`📋 No cached companies data available for ${activeTab} - attempting to load fresh data`);
        setCompaniesData([]);

        // Try to load fresh data if cache is empty
        const loadFreshCompaniesData = async () => {
          try {
            console.log(`🔄 Loading fresh companies data for ${activeTab}...`);
            const freshData = await placementService.getFilteredData({ dataType: activeTab });
            console.log(`🔄 Fresh data received:`, freshData);

            if (freshData) {
              const processedCompanies = processCompaniesFromFilteredData(freshData, activeTab);
              console.log(`🔄 Processed companies:`, processedCompanies);
              setCompaniesData(processedCompanies);

              // Update cache
              setCachedCompaniesData(prev => ({ ...prev, [activeTab]: processedCompanies }));
            }
          } catch (error) {
            console.error(`❌ Failed to load fresh companies data for ${activeTab}:`, error);
          }
        };

        loadFreshCompaniesData();
      }
    }

    // If it's the Offered card, use cached offers data (instant load!)
    if (metric.id === 'offered') {
      const cachedOffers = cachedOffersData[activeTab];
      if (cachedOffers && cachedOffers.length > 0) {
        console.log(`📋 Using cached offers data for ${activeTab}: ${cachedOffers.length} offers`);
        setOffersData(cachedOffers);
      } else {
        console.log(`📋 No cached offers data available for ${activeTab}`);
        setOffersData([]);
      }
    }

    // If it's the In Progress card, use cached in-progress data (instant load!)
    if (metric.id === 'in-progress') {
      const cachedInProgress = cachedInProgressData[activeTab];
      if (cachedInProgress && cachedInProgress.length > 0) {
        console.log(`📋 Using cached in-progress data for ${activeTab}: ${cachedInProgress.length} applications`);
        setInProgressData(cachedInProgress);
      } else {
        console.log(`📋 No cached in-progress data available for ${activeTab}`);
        setInProgressData([]);
      }
    }
  };

  const closeModal = () => {
    setSelectedMetric(null);
    setSearchTerm('');
    setStudentsData([]);
    setShowZeroAppsModal(false);
    setShowNextStepsModal(false);
    setShowCTCModal(false);
    setShowStudentStatusModal(false);
    setSelectedStatusCategory(null);
    setHoveredCategory(null);
  };

  // Helper function to generate dynamic donut chart gradient
  const getDonutGradient = () => {
    const statusData = getStatusData();
    if (statusData.length === 0) return 'conic-gradient(var(--gray) 0deg 360deg)';

    let currentAngle = 0;
    const gradientStops = [];

    statusData.forEach((item) => {
      const percentage = parseFloat(item.percentage.replace('%', ''));
      const angle = (percentage / 100) * 360;

      gradientStops.push(`${item.color} ${currentAngle}deg ${currentAngle + angle}deg`);
      currentAngle += angle;
    });

    return `conic-gradient(${gradientStops.join(', ')})`;
  };

  // Helper functions for student directory
  const filteredStudents = studentsData.filter(student => {
    if (!student || !searchTerm) return true;

    const searchLower = searchTerm.toLowerCase();

    try {
      return (
        (student.name && student.name.toLowerCase().includes(searchLower)) ||
        (student.email && student.email.toLowerCase().includes(searchLower)) ||
        (student.batch && student.batch.toLowerCase().includes(searchLower)) ||
        (student.status && student.status.toLowerCase().includes(searchLower)) ||
        (student.companies && Array.isArray(student.companies) &&
         student.companies.some((company: string) =>
           company && company.toLowerCase().includes(searchLower)
         )) ||
        (student.applications !== undefined && student.applications.toString().includes(searchTerm)) ||
        (student.interviews !== undefined && student.interviews.toString().includes(searchTerm)) ||
        (student.offers !== undefined && student.offers.toString().includes(searchTerm))
      );
    } catch (error) {
      console.error('Error filtering student:', student, error);
      return false;
    }
  });

  const exportStudentsData = () => {
    try {
      const csvContent = [
        [
          'Name', 'Email', 'Batch', 'Applications', 'Interviews', 'Offers', 'Status',
          'Type Filter', 'Companies Applied To'
        ],
        ...filteredStudents.map(student => [
          student?.name || '',
          student?.email || '',
          student?.batch || '',
          student?.applications || 0,
          student?.interviews || 0,
          student?.offers || 0,
          student?.status || '',
          activeTab.replace('-', ' '),
          (student?.companies && Array.isArray(student.companies)) ? student.companies.join('; ') : ''
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting students data:', error);
      alert('Error exporting data. Please try again.');
    }
  };

  // Extract unique values for dynamic dropdowns from current companies data
  const uniqueRoleTags = Array.from(new Set(
    companiesData
      .map(company => company.roleTag)
      .filter(tag => tag && tag !== 'N/A' && tag.trim() !== '')
  )).sort();

  const uniqueOfferRanges = Array.from(new Set(
    companiesData
      .map(company => {
        const offers = company.offers || 0;
        if (offers === 0) return '0 offers';
        if (offers === 1) return '1 offer';
        if (offers <= 5) return '2-5 offers';
        if (offers <= 10) return '6-10 offers';
        return '10+ offers';
      })
  )).sort();

  const uniqueStatuses = Array.from(new Set(
    companiesData
      .map(company => company.status)
      .filter(status => status && status !== 'Unknown' && status.trim() !== '')
  )).sort();

  // Companies filtering logic
  const filteredCompanies = companiesData.filter(company => {
    if (!company) return false;

    try {
      // Search term filtering
      if (companiesSearchTerm) {
        const searchLower = companiesSearchTerm.toLowerCase();
        const matchesSearch =
          (company.company && company.company.toLowerCase().includes(searchLower)) ||
          (company.role && company.role.toLowerCase().includes(searchLower)) ||
          (company.type && company.type.toLowerCase().includes(searchLower)) ||
          (company.roleTag && company.roleTag.toLowerCase().includes(searchLower)) ||
          (company.status && company.status.toLowerCase().includes(searchLower));

        if (!matchesSearch) return false;
      }

      // Role tag filtering
      if (selectedRoleTag && selectedRoleTag !== '') {
        if (company.roleTag?.toLowerCase() !== selectedRoleTag.toLowerCase()) {
          return false;
        }
      }

      // Offers range filtering
      if (selectedOffersFilter && selectedOffersFilter !== '') {
        const offers = company.offers || 0;
        let offerRange = '';
        if (offers === 0) offerRange = '0 offers';
        else if (offers === 1) offerRange = '1 offer';
        else if (offers <= 5) offerRange = '2-5 offers';
        else if (offers <= 10) offerRange = '6-10 offers';
        else offerRange = '10+ offers';

        if (offerRange !== selectedOffersFilter) {
          return false;
        }
      }

      // Status filtering
      if (selectedStatusFilter && selectedStatusFilter !== '') {
        if (company.status?.toLowerCase() !== selectedStatusFilter.toLowerCase()) {
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Error filtering company:', company, error);
      return false;
    }
  });

  // Offers filtering logic
  const filteredOffers = offersData.filter(offer => {
    if (!offer) return false;

    try {
      // Search term filtering across all columns
      if (offersSearchTerm) {
        const searchLower = offersSearchTerm.toLowerCase();
        const matchesSearch =
          (offer.studentName && offer.studentName.toLowerCase().includes(searchLower)) ||
          (offer.company && offer.company.toLowerCase().includes(searchLower)) ||
          (offer.role && offer.role.toLowerCase().includes(searchLower)) ||
          (offer.offeredCTC && offer.offeredCTC.toLowerCase().includes(searchLower)) ||
          (offer.acceptanceStatus && offer.acceptanceStatus.toLowerCase().includes(searchLower)) ||
          (offer.startDate && offer.startDate.toLowerCase().includes(searchLower));

        if (!matchesSearch) return false;
      }

      return true;
    } catch (error) {
      console.error('Error filtering offer:', offer, error);
      return false;
    }
  });

  // In Progress filtering logic
  const filteredInProgress = inProgressData.filter(app => {
    if (!app) return false;

    try {
      // Search term filtering across all columns
      if (inProgressSearchTerm) {
        const searchLower = inProgressSearchTerm.toLowerCase();
        const matchesSearch =
          (app.studentName && app.studentName.toLowerCase().includes(searchLower)) ||
          (app.company && app.company.toLowerCase().includes(searchLower)) ||
          (app.role && app.role.toLowerCase().includes(searchLower)) ||
          (app.screeningStatus && app.screeningStatus.toLowerCase().includes(searchLower));

        if (!matchesSearch) return false;
      }

      return true;
    } catch (error) {
      console.error('Error filtering in-progress application:', app, error);
      return false;
    }
  });

  const exportInProgressData = () => {
    try {
      const csvContent = [
        [
          'Student Name', 'Student Email', 'Company', 'Role', 'Current Screening Status',
          'Type', 'Role Tag', 'Company Status', 'Type Filter', 'Search Term'
        ],
        ...filteredInProgress.map(app => [
          app?.studentName || '',
          app?.studentEmail || '',
          app?.company || '',
          app?.role || '',
          app?.screeningStatus || '',
          app?.type || '',
          app?.roleTag || '',
          app?.companyStatus || '',
          activeTab.replace('-', ' '),
          inProgressSearchTerm || 'None'
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inprogress_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting in-progress data:', error);
      alert('Error exporting in-progress data. Please try again.');
    }
  };

  const exportOffersData = () => {
    try {
      const csvContent = [
        [
          'Student Name', 'Student Email', 'Company', 'Role', 'Offered CTC', 'Acceptance Status',
          'Start Date', 'Offer Letter Link', 'Type', 'Role Tag', 'Company Status', 'Type Filter', 'Search Term'
        ],
        ...filteredOffers.map(offer => [
          offer?.studentName || '',
          offer?.studentEmail || '',
          offer?.company || '',
          offer?.role || '',
          offer?.offeredCTC || '',
          offer?.acceptanceStatus || '',
          offer?.startDate || '',
          offer?.offerLetterLink || 'N/A',
          offer?.type || '',
          offer?.roleTag || '',
          offer?.companyStatus || '',
          activeTab.replace('-', ' '),
          offersSearchTerm || 'None'
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `offers_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting offers data:', error);
      alert('Error exporting offers data. Please try again.');
    }
  };

  const exportCompaniesData = () => {
    try {
      const csvContent = [
        [
          'Company', 'Role', 'Type', 'Role Tag', 'Applications', 'Offers', 'Conversion Rate', 'Status',
          'Type Filter', 'Search Term', 'Role Tag Filter', 'Offers Filter', 'Status Filter'
        ],
        ...filteredCompanies.map(company => [
          company?.company || '',
          company?.role || '',
          company?.type || '',
          company?.roleTag || '',
          company?.applications || 0,
          company?.offers || 0,
          company?.conversion || '0%',
          company?.status || '',
          activeTab.replace('-', ' '),
          companiesSearchTerm || 'None',
          selectedRoleTag || 'All',
          selectedOffersFilter || 'All',
          selectedStatusFilter || 'All'
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `companies_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting companies data:', error);
      alert('Error exporting companies data. Please try again.');
    }
  };

  // Helper to get status data for a specific tab type
  const getStatusDataForTab = (tabType: DataType) => {
    const statusDist = studentStatusDistributionData[tabType];

    if (!statusDist?.students) {
      return [
        { label: 'Loading...', value: 0, color: 'var(--success)', percentage: '0%' }
      ];
    }

    const students = statusDist.students;
    const totalStudents = students.length || 1;

    // Helper to count students by status and get color
    const getStatusInfo = (statusName: string, defaultColor: string) => {
      const matchingStudents = students.filter((s: any) => s.status === statusName);
      const color = matchingStudents.length > 0 ? matchingStudents[0].statusColor : defaultColor;
      return {
        value: matchingStudents.length,
        color: color || defaultColor
      };
    };

    // Create chart data based on tab type
    if (tabType === 'internship') {
      const statusConfig = [
        { label: 'Offered', status: 'Offered', color: '#10b981', category: 'offered' },
        { label: 'Self Placed', status: 'Self Placed', color: '#3b82f6', category: 'selfPlaced' },
        { label: 'Withdrawn', status: 'Withdrawn', color: '#f59e0b', category: 'withdrawn' },
        { label: 'In Progress', status: 'In Progress', color: '#eab308', category: 'inProgress' },
        { label: 'Awaiting Response', status: 'Awaiting Response', color: '#06b6d4', category: 'awaitingResponse' },
        { label: 'Rejected', status: 'Rejected', color: '#ef4444', category: 'rejected' }
      ];

      return statusConfig.map(config => {
        const info = getStatusInfo(config.status, config.color);
        return {
          label: config.label,
          value: info.value,
          color: info.color,
          percentage: `${Math.round((info.value / totalStudents) * 100)}%`,
          category: config.category
        };
      }).filter(item => item.value > 0);
    } else if (tabType === 'full-time') {
      const statusConfig = [
        { label: 'Placed', status: 'Placed', color: '#10b981', category: 'placed' },
        { label: 'Offered - Not Accepted', status: 'Offered - Not Accepted', color: '#f59e0b', category: 'offeredNotAccepted' },
        { label: 'In Progress', status: 'In Progress', color: '#3b82f6', category: 'interviewInProgress' },
        { label: 'Applied - Waiting', status: 'Applied - Waiting', color: '#eab308', category: 'appliedWaiting' },
        { label: 'No Active Companies', status: 'No Active Companies', color: '#6b7280', category: 'noActiveCompanies' },
        { label: 'Rejected', status: 'Rejected', color: '#ef4444', category: 'rejected' },
        { label: 'Withdrawn', status: 'Withdrawn', color: '#9333ea', category: 'withdrawn' }
      ];

      return statusConfig.map(config => {
        const info = getStatusInfo(config.status, config.color);
        return {
          label: config.label,
          value: info.value,
          color: info.color,
          percentage: `${Math.round((info.value / totalStudents) * 100)}%`,
          category: config.category
        };
      }).filter(item => item.value > 0);
    } else {
      // 'all' tab - all statuses combined
      const allStatuses = [...new Set(students.map((s: any) => s.status))];

      return allStatuses.map((status: any) => {
        const info = getStatusInfo(status, '#6b7280');
        return {
          label: status,
          value: info.value,
          color: info.color,
          percentage: `${Math.round((info.value / totalStudents) * 100)}%`,
          category: status.toLowerCase().replace(/\s+/g, '')
        };
      }).filter(item => item.value > 0);
    }
  };

  // Wrapper function for backward compatibility
  const getStatusData = () => getStatusDataForTab(activeTab);

  // Helper to generate donut gradient for a specific tab type
  const getDonutGradientForTab = (tabType: DataType) => {
    const statusData = getStatusDataForTab(tabType);
    if (statusData.length === 0) return 'conic-gradient(var(--gray) 0deg 360deg)';

    let currentAngle = 0;
    const gradientStops = [];

    statusData.forEach((item) => {
      const percentage = parseFloat(item.percentage.replace('%', ''));
      const angle = (percentage / 100) * 360;

      gradientStops.push(`${item.color} ${currentAngle}deg ${currentAngle + angle}deg`);
      currentAngle += angle;
    });

    return `conic-gradient(${gradientStops.join(', ')})`;
  };

  const getTypeData = () => {
    if (!overviewData?.chartData?.typeDistribution) {
      return [];
    }

    const typeData = overviewData.chartData.typeDistribution;
    const total = Object.values(typeData).reduce((sum: number, val: any) => sum + (val || 0), 0);

    return Object.entries(typeData).map(([type, value]: [string, any]) => ({
      type,
      value: value || 0,
      color: type.toLowerCase().includes('full') ? 'var(--primary)' :
             type.toLowerCase().includes('intern') ? 'var(--golden-poppy)' : 'var(--info)',
      percentage: total > 0 ? Math.round((value / total) * 100) : 0
    })).filter(item => item.value > 0);
  };

  const getFunnelData = () => {
    if (!overviewData?.chartData?.conversionFunnel) {
      return [];
    }

    const funnel = overviewData.chartData.conversionFunnel;
    const total = funnel.applied || 1;

    return [
      { label: 'Applied', value: funnel.applied || 0, width: '100%', color: 'var(--primary)' },
      { label: 'Screening', value: funnel.screening || 0, width: `${Math.round(((funnel.screening || 0) / total) * 100)}%`, color: 'var(--golden-poppy)' },
      { label: 'Interview', value: funnel.interview || 0, width: `${Math.round(((funnel.interview || 0) / total) * 100)}%`, color: 'var(--warning)' },
      { label: 'Final Round', value: funnel.finalRound || 0, width: `${Math.round(((funnel.finalRound || 0) / total) * 100)}%`, color: 'var(--info)' },
      { label: 'Offered', value: funnel.offered || 0, width: `${Math.round(((funnel.offered || 0) / total) * 100)}%`, color: 'var(--success)' }
    ];
  };

  // Calculate effective tab for modal (use modalTabType if set, otherwise activeTab)
  const effectiveTab = useMemo(() => modalTabType || activeTab, [modalTabType, activeTab]);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              Overview
            </h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Comprehensive placement dashboard with key metrics and insights
            </p>
            {overviewData?.lastUpdated && (
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                Last updated: {overviewData.lastUpdated}
              </p>
            )}
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
        {error && (
          <div className="mt-4 p-3 rounded-lg border" style={{ backgroundColor: 'var(--error)20', borderColor: 'var(--error)', color: 'var(--error)' }}>
            <p className="text-sm">⚠️ {error}</p>
            <button
              onClick={loadOverviewData}
              className="text-sm underline mt-1"
              style={{ color: 'var(--error)' }}
            >
              Try again
            </button>
          </div>
        )}
      </div>

      {/* Data Type Filter Tabs */}
      <div className="mb-6">
        {!overviewData || (loading && refreshing) ? (
          <TabsSkeleton />
        ) : (
          <div className="flex space-x-1 p-1 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                disabled={!dataReady}
                className={`flex-1 px-4 py-3 rounded-md font-medium transition-all duration-200 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed`}
              style={{
                backgroundColor: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'var(--text-primary)',
              }}
            >
              <span>{tab.label}</span>
              <span
                className="px-2 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: activeTab === tab.id ? 'rgba(255,255,255,0.2)' : 'var(--surface)',
                  color: activeTab === tab.id ? 'white' : 'var(--text-secondary)'
                }}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
        )}
      </div>

      {/* 8 Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {!overviewData || (loading && refreshing) ? (
          // Show skeleton loading for 8 cards when no data or during refresh
          Array.from({ length: 8 }).map((_, index) => (
            <MetricSkeleton key={`skeleton-${index}`} />
          ))
        ) : (
          metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              onClick={() => handleMetricClick(card)}
              className={`p-6 rounded-lg border transition-all duration-200 ${
                dataReady
                  ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1'
                  : 'cursor-not-allowed opacity-60'
              }`}
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)'
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: card.color + '20' }}
                >
                  <Icon className="w-6 h-6" style={{ color: card.color }} />
                </div>
                <Eye className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
              </div>
              <div className="mb-2">
                <h3 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                  {card.value}
                </h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {card.title}
                </p>
              </div>
              {card.trend && (
                <div className="flex items-center">
                  <span
                    className="text-sm font-medium"
                    style={{
                      color: card.trend.startsWith('+') ? 'var(--success)' :
                             card.trend.startsWith('-') && card.id !== 'avg-response-time' ? 'var(--error)' :
                             'var(--success)'
                    }}
                  >
                    {card.trend}
                  </span>
                  <span className="text-sm ml-1" style={{ color: 'var(--text-secondary)' }}>
                    from last month
                  </span>
                </div>
              )}
            </div>
          );
        })
        )}
      </div>

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {!overviewData || (loading && refreshing) ? (
          <>
            <ChartSkeleton />
            <ChartSkeleton />
            <ActivitySkeleton />
          </>
        ) : (
          <>
            {/* Status Distribution Chart */}
            <div className="lg:col-span-2 p-6 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Student Status Distribution
            </h3>
            <button
              onClick={() => setShowStudentStatusModal(true)}
              className="text-sm px-3 py-1 rounded-md hover:bg-opacity-80 transition-colors"
              style={{ backgroundColor: 'var(--background)', color: 'var(--text-secondary)' }}
            >
              View Details
            </button>
          </div>
          <div className="h-64">
            {activeTab === 'all' ? (
              /* Two Donuts Side-by-Side for ALL Details Tab */
              <div className="grid grid-cols-2 gap-6 h-full">
                {/* Internship Donut */}
                <div className="flex flex-col">
                  <div className="text-center mb-2">
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Internship</span>
                  </div>
                  <div className="flex flex-col items-center justify-center flex-1">
                    <div className="relative w-28 h-28 mb-3">
                      <div
                        className="absolute inset-0 rounded-full cursor-pointer transition-transform hover:scale-105"
                        style={{ background: getDonutGradientForTab('internship') }}
                        onClick={() => {
                          setSelectedStatusCategory(null);
                          setModalTabType('internship');
                          setShowStudentStatusModal(true);
                        }}
                      />
                      <div
                        className="absolute inset-3 rounded-full flex items-center justify-center pointer-events-none"
                        style={{ backgroundColor: 'var(--background)' }}
                      >
                        <div className="text-center">
                          <div className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                            {studentStatusDistributionData['internship']?.totalStudents || 0}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            Students
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Internship Legend */}
                    <div className="space-y-1 w-full">
                      {getStatusDataForTab('internship').slice(0, 4).map((item, index) => (
                        <button
                          key={index}
                          onClick={() => {
                            if (item.category && dataReady) {
                              setSelectedStatusCategory(item.category);
                              setModalTabType('internship');
                              setShowStudentStatusModal(true);
                            }
                          }}
                          className="flex items-center justify-between p-1 rounded hover:bg-opacity-10 hover:bg-gray-100 transition-colors text-left w-full"
                          disabled={!dataReady || !item.category}
                          style={{
                            cursor: dataReady && item.category ? 'pointer' : 'default',
                          }}
                        >
                          <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              {item.label}
                            </span>
                          </div>
                          <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                            {item.value}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Full-Time Donut */}
                <div className="flex flex-col">
                  <div className="text-center mb-2">
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Full-Time</span>
                  </div>
                  <div className="flex flex-col items-center justify-center flex-1">
                    <div className="relative w-28 h-28 mb-3">
                      <div
                        className="absolute inset-0 rounded-full cursor-pointer transition-transform hover:scale-105"
                        style={{ background: getDonutGradientForTab('full-time') }}
                        onClick={() => {
                          setSelectedStatusCategory(null);
                          setModalTabType('full-time');
                          setShowStudentStatusModal(true);
                        }}
                      />
                      <div
                        className="absolute inset-3 rounded-full flex items-center justify-center pointer-events-none"
                        style={{ backgroundColor: 'var(--background)' }}
                      >
                        <div className="text-center">
                          <div className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                            {studentStatusDistributionData['full-time']?.totalStudents || 0}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            Students
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Full-Time Legend */}
                    <div className="space-y-1 w-full">
                      {getStatusDataForTab('full-time').slice(0, 4).map((item, index) => (
                        <button
                          key={index}
                          onClick={() => {
                            if (item.category && dataReady) {
                              setSelectedStatusCategory(item.category);
                              setModalTabType('full-time');
                              setShowStudentStatusModal(true);
                            }
                          }}
                          className="flex items-center justify-between p-1 rounded hover:bg-opacity-10 hover:bg-gray-100 transition-colors text-left w-full"
                          disabled={!dataReady || !item.category}
                          style={{
                            cursor: dataReady && item.category ? 'pointer' : 'default',
                          }}
                        >
                          <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              {item.label}
                            </span>
                          </div>
                          <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                            {item.value}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Single Donut for Internship/Full-Time Tabs */
              <div className="grid grid-cols-2 gap-4 h-full">
                {/* Donut Chart Representation */}
                <div className="flex items-center justify-center relative">
                  <div className="relative w-32 h-32">
                    <div
                      className="absolute inset-0 rounded-full cursor-pointer transition-transform hover:scale-105"
                      style={{ background: getDonutGradient() }}
                      onMouseMove={(e) => {
                        // Calculate which segment is being hovered based on mouse position
                        const rect = e.currentTarget.getBoundingClientRect();
                        const centerX = rect.left + rect.width / 2;
                        const centerY = rect.top + rect.height / 2;
                        const mouseX = e.clientX - centerX;
                        const mouseY = e.clientY - centerY;

                        // Calculate angle from center
                        let angle = Math.atan2(mouseY, mouseX) * 180 / Math.PI;
                        if (angle < 0) angle += 360;
                        // Adjust for conic-gradient starting at 12 o'clock
                        angle = (angle + 90) % 360;

                        // Find which segment this angle corresponds to
                        const statusData = getStatusData();
                        let currentAngle = 0;
                        for (let i = 0; i < statusData.length; i++) {
                          const percentage = parseFloat(statusData[i].percentage.replace('%', ''));
                          const segmentAngle = (percentage / 100) * 360;
                          if (angle >= currentAngle && angle < currentAngle + segmentAngle) {
                            setHoveredCategory(statusData[i]);
                            break;
                          }
                          currentAngle += segmentAngle;
                        }
                      }}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() => setShowStudentStatusModal(true)}
                    />
                    <div
                      className="absolute inset-4 rounded-full flex items-center justify-center pointer-events-none"
                      style={{ backgroundColor: 'var(--background)' }}
                    >
                      <div className="text-center">
                        <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                          {studentStatusDistributionData[activeTab]?.totalStudents || overviewData?.totalRecords || '...'}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {studentStatusDistributionData[activeTab] ? 'Students' : 'Total'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Hover Tooltip */}
                  {hoveredCategory && (
                    <div
                      className="absolute z-10 px-3 py-2 rounded-lg shadow-lg border pointer-events-none"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        top: '-60px',
                        left: '50%',
                        transform: 'translateX(-50%)'
                      }}
                    >
                      <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        {hoveredCategory.label}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {hoveredCategory.value} students ({hoveredCategory.percentage})
                      </div>
                      <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        Click to view details
                      </div>
                    </div>
                  )}
                </div>
                {/* Legend */}
                <div className="flex flex-col justify-center space-y-3">
                  {getStatusData().map((item, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        if (item.category && dataReady) {
                          setSelectedStatusCategory(item.category);
                          setShowStudentStatusModal(true);
                        }
                      }}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-opacity-10 hover:bg-gray-100 transition-colors text-left"
                      disabled={!dataReady || !item.category}
                      style={{
                        cursor: dataReady && item.category ? 'pointer' : 'default',
                        opacity: dataReady ? 1 : 0.7
                      }}
                    >
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          {item.value}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          ({item.percentage})
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="p-6 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Recent Activity
            </h3>
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Latest Applications</span>
            </div>
          </div>
          <div className="space-y-3 h-64 overflow-y-auto">
            {!overviewData?.recentActivity || overviewData.recentActivity.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p style={{ color: 'var(--text-secondary)' }}>
                  {loading ? 'Loading activity...' : 'No recent activity'}
                </p>
              </div>
            ) : (
              overviewData.recentActivity.slice(0, 10).map((activity: any, index: number) => (
                <div
                  key={`${activity.id}-${index}`}
                  className="flex items-start space-x-3 p-3 rounded-lg hover:bg-opacity-50 cursor-pointer transition-colors border"
                  style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--primary)20' }}
                  >
                    <Users className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                      {activity.studentName}
                    </div>
                    {(activity.rolePreferred1 || activity.rolePreferred2) && (
                      <div className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>
                        Preferences: {activity.rolePreferred1 || 'N/A'} {activity.rolePreferred2 ? `• ${activity.rolePreferred2}` : ''}
                      </div>
                    )}
                    <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                      <span className="font-medium">{activity.company}</span>
                      {' • '}
                      <span>{activity.role}</span>
                      {activity.roleTag && (
                        <>
                          {' • '}
                          <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--primary)20', color: 'var(--primary)' }}>
                            {activity.roleTag}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {formatTimestamp(activity.timestamp)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <button
              onClick={() => setShowRecentActivityModal(true)}
              className="w-full text-sm py-2 px-4 rounded-md font-medium transition-colors hover:bg-opacity-80"
              style={{ backgroundColor: 'var(--primary)', color: 'white' }}
            >
              View All Activity
            </button>
          </div>
        </div>
            </>
        )}
      </div>

      {/* Type Distribution and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {!overviewData || (loading && refreshing) ? (
          <>
            <ChartSkeleton />
            <ActivitySkeleton />
          </>
        ) : (
          <>
            {/* Type Distribution */}
            <div className="p-6 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Type Distribution
            </h3>
            <Filter className="w-4 h-4 cursor-pointer" style={{ color: 'var(--text-secondary)' }} />
          </div>
          <div className="space-y-4">
            {getTypeData().map((item, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {item.type}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {item.value}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      ({item.percentage}%)
                    </span>
                  </div>
                </div>
                <div
                  className="h-2 rounded-full"
                  style={{ backgroundColor: 'var(--background)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: item.color
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between text-sm">
              <span style={{ color: 'var(--text-secondary)' }}>Total Applications</span>
              <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                {overviewData?.totalRecords || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="p-6 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Recent Activity
            </h3>
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Today</span>
            </div>
          </div>
          <div className="space-y-4 h-64 overflow-y-auto">
            {!overviewData?.recentActivity || overviewData.recentActivity.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p style={{ color: 'var(--text-secondary)' }}>
                  {loading ? 'Loading activity...' : 'No recent activity'}
                </p>
              </div>
            ) : (
              overviewData.recentActivity.slice(0, 5).map((activity: any) => (
                <div
                  key={activity.id}
                  className="flex items-start space-x-3 p-3 rounded-lg hover:bg-opacity-50 cursor-pointer transition-colors"
                  style={{ backgroundColor: 'var(--background)' }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--primary)20' }}
                  >
                    <Users className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm">
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {activity.studentName}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {' '}applied to{' '}
                      </span>
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {activity.company}
                      </span>
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {activity.timestamp}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <button
              className="w-full text-sm py-2 px-4 rounded-md font-medium transition-colors hover:bg-opacity-80"
              style={{ backgroundColor: 'var(--primary)', color: 'white' }}
            >
              View All Activity
            </button>
          </div>
        </div>
            </>
        )}
      </div>

      {/* Modal for Metric Details */}
      {selectedMetric && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={closeModal}
        >
          <div
            className="bg-white rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto"
            style={{ backgroundColor: 'var(--surface)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: selectedMetric.color + '20' }}
                >
                  <selectedMetric.icon className="w-6 h-6" style={{ color: selectedMetric.color }} />
                </div>
                <div>
                  <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                    {selectedMetric.title}
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {selectedMetric.description}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100"
                style={{ color: 'var(--text-secondary)' }}
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

{selectedMetric.id === 'total-students' ? (
              /* Total Students Directory Modal */
              <div className="space-y-4">
                {/* Modal Header Section */}
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                      Student Directory
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Comprehensive view of all students and their placement metrics for {activeTab.replace('-', ' ')} filter
                    </p>
                  </div>

                  {/* Search and Export Controls */}
                  <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                      <input
                        type="text"
                        placeholder="Search students..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-primary)'
                        }}
                      />
                    </div>

                    <button
                      onClick={exportStudentsData}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-opacity-80"
                      style={{ backgroundColor: 'var(--success)', color: 'white' }}
                    >
                      <Download className="w-4 h-4" />
                      Export Students
                    </button>
                  </div>
                </div>

                {/* Students Table */}
                <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  {filteredStudents.length === 0 ? (
                    <div className="p-8 text-center">
                      <Users className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--text-secondary)' }} />
                      <p style={{ color: 'var(--text-secondary)' }}>
                        {searchTerm ? 'No students found matching your search.' : 'No students data available.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Table Header */}
                      <div className="bg-gray-50 border-b" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                        <div className="grid grid-cols-7 gap-4 px-4 py-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          <div>Name</div>
                          <div>Email</div>
                          <div>Batch</div>
                          <div className="text-center">Applications</div>
                          <div className="text-center">Interviews</div>
                          <div className="text-center">Offers</div>
                          <div className="text-center">Status</div>
                        </div>
                      </div>

                      {/* Table Body */}
                      <div className="max-h-96 overflow-y-auto">
                        {filteredStudents.map((student, index) => {
                          if (!student) return null;

                          return (
                            <div
                              key={student.email || index}
                              className="grid grid-cols-7 gap-4 px-4 py-3 text-sm border-b hover:bg-opacity-50 transition-colors"
                              style={{
                                backgroundColor: index % 2 === 0 ? 'var(--surface)' : 'var(--background)',
                                borderColor: 'var(--border)'
                              }}
                            >
                              {/* Name Column */}
                              <div className="flex items-center min-w-0">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs mr-3"
                                     style={{ backgroundColor: (selectedMetric?.color || 'var(--primary)') + '20', color: selectedMetric?.color || 'var(--primary)' }}>
                                  {(student.name || 'U').charAt(0).toUpperCase()}
                                </div>
                                <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                                  {student.name || 'Unknown'}
                                </span>
                              </div>

                              {/* Email Column */}
                              <div className="flex items-center min-w-0">
                                <span className="truncate text-sm" style={{ color: 'var(--text-secondary)' }}>
                                  {student.email || 'N/A'}
                                </span>
                              </div>

                              {/* Batch Column */}
                              <div className="flex items-center">
                                <span style={{ color: 'var(--text-primary)' }}>
                                  {student.batch || 'N/A'}
                                </span>
                              </div>

                              {/* Applications Column */}
                              <div className="flex items-center justify-center">
                                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                                  {student.applications || 0}
                              </span>
                            </div>

                              {/* Interviews Column */}
                              <div className="flex items-center justify-center">
                                <span className="font-medium" style={{
                                  color: (student.interviews || 0) > 0 ? 'var(--info)' : 'var(--text-primary)'
                                }}>
                                  {student.interviews || 0}
                                </span>
                              </div>

                              {/* Offers Column */}
                              <div className="flex items-center justify-center">
                                <span className="font-medium" style={{
                                  color: (student.offers || 0) > 0 ? 'var(--success)' : 'var(--text-primary)'
                                }}>
                                  {student.offers || 0}
                                </span>
                              </div>

                              {/* Status Column */}
                              <div className="flex items-center justify-center">
                                <span
                                  className="px-2 py-1 rounded-full text-xs font-medium"
                                  style={{
                                    backgroundColor: (student.statusColor || 'var(--text-secondary)') + '20',
                                    color: student.statusColor || 'var(--text-secondary)',
                                    border: `1px solid ${(student.statusColor || 'var(--text-secondary)')}30`
                                  }}
                                >
                                  {student.status || 'Unknown'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Table Footer */}
                      {filteredStudents.length > 0 && (
                        <div className="px-4 py-3 border-t text-sm" style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--background)',
                          color: 'var(--text-secondary)'
                        }}>
                          <div className="flex justify-between items-center">
                            <span>
                              Showing {filteredStudents.length} of {studentsData.length} students
                              {searchTerm && ` matching "${searchTerm}"`}
                            </span>
                            <span className="text-xs">
                              Filter: {activeTab.replace('-', ' ')}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : selectedMetric.id === 'unique-companies' ? (
              /* Unique Companies Modal */
              <div className="space-y-4">
                {/* Modal Header Section */}
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                      Companies Directory
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Comprehensive view of all companies, roles, and placement metrics for {activeTab.replace('-', ' ')} filter
                    </p>
                  </div>

                  {/* Search, Filter and Export Controls */}
                  <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="flex flex-col sm:flex-row gap-3 flex-1">
                      {/* Search Input */}
                      <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                        <input
                          type="text"
                          placeholder="Search companies, roles..."
                          value={companiesSearchTerm}
                          onChange={(e) => setCompaniesSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 rounded-lg border"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--text-primary)'
                          }}
                        />
                      </div>

                      {/* Dynamic Role Tag Filter */}
                      <div className="relative">
                        <select
                          value={selectedRoleTag}
                          onChange={(e) => setSelectedRoleTag(e.target.value)}
                          className="px-4 py-2 rounded-lg border pr-8 min-w-[140px]"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--text-primary)'
                          }}
                        >
                          <option value="">All Role Tags</option>
                          {uniqueRoleTags.map(tag => (
                            <option key={tag} value={tag}>{tag}</option>
                          ))}
                        </select>
                      </div>

                      {/* Dynamic Offers Filter */}
                      <div className="relative">
                        <select
                          value={selectedOffersFilter}
                          onChange={(e) => setSelectedOffersFilter(e.target.value)}
                          className="px-4 py-2 rounded-lg border pr-8 min-w-[120px]"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--text-primary)'
                          }}
                        >
                          <option value="">All Offers</option>
                          {uniqueOfferRanges.map(range => (
                            <option key={range} value={range}>{range}</option>
                          ))}
                        </select>
                      </div>

                      {/* Dynamic Status Filter */}
                      <div className="relative">
                        <select
                          value={selectedStatusFilter}
                          onChange={(e) => setSelectedStatusFilter(e.target.value)}
                          className="px-4 py-2 rounded-lg border pr-8 min-w-[120px]"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--text-primary)'
                          }}
                        >
                          <option value="">All Status</option>
                          {uniqueStatuses.map(status => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={exportCompaniesData}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-opacity-80"
                      style={{ backgroundColor: 'var(--success)', color: 'white' }}
                    >
                      <Download className="w-4 h-4" />
                      Export Companies
                    </button>
                  </div>
                </div>

                {/* Companies Table */}
                <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  {filteredCompanies.length === 0 ? (
                    <div className="p-8 text-center">
                      <Building className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--text-secondary)' }} />
                      <p style={{ color: 'var(--text-secondary)' }}>
                        {(companiesSearchTerm || selectedRoleTag || selectedOffersFilter || selectedStatusFilter) ? 'No companies found matching your search/filters.' : 'No companies data available.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Table Header */}
                      <div className="bg-gray-50 border-b" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                        <div className="grid grid-cols-8 gap-3 px-4 py-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          <div>Company</div>
                          <div>Role</div>
                          <div className="text-center">Type</div>
                          <div className="text-center">Role Tag</div>
                          <div className="text-center">Applications</div>
                          <div className="text-center">Offers</div>
                          <div className="text-center">Conversion</div>
                          <div className="text-center">Status</div>
                        </div>
                      </div>

                      {/* Table Body */}
                      <div className="max-h-96 overflow-y-auto">
                        {filteredCompanies.map((company, index) => {
                          if (!company) return null;

                          return (
                            <div
                              key={`${company.company}-${company.role}-${index}`}
                              className="grid grid-cols-8 gap-3 px-4 py-3 text-sm border-b hover:bg-opacity-50 transition-colors"
                              style={{
                                backgroundColor: index % 2 === 0 ? 'var(--surface)' : 'var(--background)',
                                borderColor: 'var(--border)'
                              }}
                            >
                              {/* Company Column */}
                              <div className="flex items-center min-w-0">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs mr-3"
                                     style={{ backgroundColor: (selectedMetric?.color || 'var(--primary)') + '20', color: selectedMetric?.color || 'var(--primary)' }}>
                                  {(company.company || 'C').charAt(0).toUpperCase()}
                                </div>
                                <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }} title={company.company}>
                                  {company.company || 'Unknown'}
                                </span>
                              </div>

                              {/* Role Column */}
                              <div className="flex items-center min-w-0">
                                <span className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }} title={company.role}>
                                  {company.role || 'N/A'}
                                </span>
                              </div>

                              {/* Type Column */}
                              <div className="flex items-center justify-center">
                                <span
                                  className="px-2 py-1 rounded-full text-xs font-medium"
                                  style={{
                                    backgroundColor: company.type?.toLowerCase().includes('intern') ? 'var(--info)20' : 'var(--primary)20',
                                    color: company.type?.toLowerCase().includes('intern') ? 'var(--info)' : 'var(--primary)',
                                    border: `1px solid ${company.type?.toLowerCase().includes('intern') ? 'var(--info)' : 'var(--primary)'}30`
                                  }}
                                >
                                  {company.type?.toLowerCase().includes('intern') ? 'INT' : 'FT'}
                                </span>
                              </div>

                              {/* Role Tag Column */}
                              <div className="flex items-center justify-center">
                                <span
                                  className="px-2 py-1 rounded-full text-xs font-medium uppercase"
                                  style={{
                                    backgroundColor: 'var(--surface)',
                                    color: 'var(--text-secondary)',
                                    border: `1px solid var(--border)`
                                  }}
                                >
                                  {company.roleTag || 'N/A'}
                                </span>
                              </div>

                              {/* Applications Column */}
                              <div className="flex items-center justify-center">
                                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                                  {company.applications || 0}
                                </span>
                              </div>

                              {/* Offers Column */}
                              <div className="flex items-center justify-center">
                                <span className="font-medium" style={{
                                  color: (company.offers || 0) > 0 ? 'var(--success)' : 'var(--text-primary)'
                                }}>
                                  {company.offers || 0}
                                </span>
                              </div>

                              {/* Conversion Column */}
                              <div className="flex items-center justify-center">
                                <span
                                  className="font-medium"
                                  style={{
                                    color: parseFloat(company.conversion || '0') > 0 ? 'var(--success)' : 'var(--text-secondary)'
                                  }}
                                >
                                  {company.conversion || '0%'}
                                </span>
                              </div>

                              {/* Status Column */}
                              <div className="flex items-center justify-center">
                                <span
                                  className="px-2 py-1 rounded-full text-xs font-medium"
                                  style={{
                                    backgroundColor: (company.statusColor || 'var(--text-secondary)') + '20',
                                    color: company.statusColor || 'var(--text-secondary)',
                                    border: `1px solid ${(company.statusColor || 'var(--text-secondary)')}30`
                                  }}
                                >
                                  {company.status || 'Unknown'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Table Footer */}
                      {filteredCompanies.length > 0 && (
                        <div className="px-4 py-3 border-t text-sm" style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--background)',
                          color: 'var(--text-secondary)'
                        }}>
                          <div className="flex justify-between items-center">
                            <span>
                              Showing {filteredCompanies.length} of {companiesData.length} company-role combinations
                              {(companiesSearchTerm || selectedRoleTag || selectedOffersFilter || selectedStatusFilter) && ` matching filters`}
                            </span>
                            <span className="text-xs">
                              Filter: {activeTab.replace('-', ' ')}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : selectedMetric.id === 'offered' ? (
              /* Total Offers Modal */
              <div className="space-y-4">
                {/* Modal Header Section */}
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                      Offer Management
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      All offers received by students for {activeTab.replace('-', ' ')} positions
                    </p>
                  </div>

                  {/* Search and Export Controls */}
                  <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                      <input
                        type="text"
                        placeholder="Search offers..."
                        value={offersSearchTerm}
                        onChange={(e) => setOffersSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-primary)'
                        }}
                      />
                    </div>

                    <button
                      onClick={exportOffersData}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-opacity-80"
                      style={{ backgroundColor: 'var(--success)', color: 'white' }}
                    >
                      <Download className="w-4 h-4" />
                      Export Offers
                    </button>
                  </div>
                </div>

                {/* Offers Table */}
                <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  {filteredOffers.length === 0 ? (
                    <div className="p-8 text-center">
                      <Trophy className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--text-secondary)' }} />
                      <p style={{ color: 'var(--text-secondary)' }}>
                        {offersSearchTerm ? 'No offers found matching your search.' : 'No offers data available.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Table Header */}
                      <div className="bg-gray-50 border-b" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                        <div className="grid grid-cols-7 gap-3 px-4 py-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          <div>Student</div>
                          <div>Company</div>
                          <div>Role</div>
                          <div className="text-center">Offered CTC</div>
                          <div className="text-center">Acceptance Status</div>
                          <div className="text-center">Start Date</div>
                          <div className="text-center">Offer Letter</div>
                        </div>
                      </div>

                      {/* Table Body */}
                      <div className="max-h-96 overflow-y-auto">
                        {filteredOffers.map((offer, index) => {
                          if (!offer) return null;

                          return (
                            <div
                              key={`${offer.studentEmail}-${offer.company}-${offer.role}-${index}`}
                              className="grid grid-cols-7 gap-3 px-4 py-3 text-sm border-b hover:bg-opacity-50 transition-colors"
                              style={{
                                backgroundColor: index % 2 === 0 ? 'var(--surface)' : 'var(--background)',
                                borderColor: 'var(--border)'
                              }}
                            >
                              {/* Student Column */}
                              <div className="flex items-center min-w-0">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs mr-3"
                                     style={{ backgroundColor: (selectedMetric?.color || 'var(--primary)') + '20', color: selectedMetric?.color || 'var(--primary)' }}>
                                  {(offer.studentName || 'U').charAt(0).toUpperCase()}
                                </div>
                                <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }} title={offer.studentName}>
                                  {offer.studentName || 'Unknown'}
                                </span>
                              </div>

                              {/* Company Column */}
                              <div className="flex items-center min-w-0">
                                <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }} title={offer.company}>
                                  {offer.company || 'Unknown'}
                                </span>
                              </div>

                              {/* Role Column */}
                              <div className="flex items-center min-w-0">
                                <span className="truncate text-sm" style={{ color: 'var(--text-primary)' }} title={offer.role}>
                                  {offer.role || 'N/A'}
                                </span>
                              </div>

                              {/* Offered CTC Column */}
                              <div className="flex items-center justify-center">
                                <span className="font-medium" style={{ color: 'var(--success)' }}>
                                  {offer.offeredCTC || 'N/A'}
                                </span>
                              </div>

                              {/* Acceptance Status Column */}
                              <div className="flex items-center justify-center">
                                <span
                                  className="px-2 py-1 rounded-full text-xs font-medium"
                                  style={{
                                    backgroundColor: (offer.statusColor || 'var(--text-secondary)') + '20',
                                    color: offer.statusColor || 'var(--text-secondary)',
                                    border: `1px solid ${(offer.statusColor || 'var(--text-secondary)')}30`
                                  }}
                                >
                                  {offer.acceptanceStatus || 'Pending'}
                                </span>
                              </div>

                              {/* Start Date Column */}
                              <div className="flex items-center justify-center">
                                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                                  {offer.startDate || 'N/A'}
                                </span>
                              </div>

                              {/* Offer Letter Column */}
                              <div className="flex items-center justify-center">
                                {offer.offerLetterLink ? (
                                  <a
                                    href={offer.offerLetterLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm font-medium hover:underline"
                                    style={{ color: 'var(--primary)' }}
                                  >
                                    View
                                  </a>
                                ) : (
                                  <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                    N/A
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Table Footer */}
                      {filteredOffers.length > 0 && (
                        <div className="px-4 py-3 border-t text-sm" style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--background)',
                          color: 'var(--text-secondary)'
                        }}>
                          <div className="flex justify-between items-center">
                            <span>
                              Showing {filteredOffers.length} of {offersData.length} offers
                              {offersSearchTerm && ` matching "${offersSearchTerm}"`}
                            </span>
                            <span className="text-xs">
                              Filter: {activeTab.replace('-', ' ')}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : selectedMetric.id === 'in-progress' ? (
              /* In Progress Modal */
              <div className="space-y-4">
                {/* Modal Header Section */}
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                      Applications in Progress
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Applications with ongoing screening processes for {activeTab.replace('-', ' ')} positions
                    </p>
                  </div>

                  {/* Search and Export Controls */}
                  <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                      <input
                        type="text"
                        placeholder="Search applications..."
                        value={inProgressSearchTerm}
                        onChange={(e) => setInProgressSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-primary)'
                        }}
                      />
                    </div>

                    <button
                      onClick={exportInProgressData}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-opacity-80"
                      style={{ backgroundColor: 'var(--success)', color: 'white' }}
                    >
                      <Download className="w-4 h-4" />
                      Export Applications
                    </button>
                  </div>
                </div>

                {/* In Progress Table */}
                <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  {filteredInProgress.length === 0 ? (
                    <div className="p-8 text-center">
                      <Clock className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--text-secondary)' }} />
                      <p style={{ color: 'var(--text-secondary)' }}>
                        {inProgressSearchTerm ? 'No in-progress applications found matching your search.' : 'No in-progress applications available.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Table Header */}
                      <div className="bg-gray-50 border-b" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                        <div className="grid grid-cols-4 gap-4 px-4 py-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          <div>Student</div>
                          <div>Company</div>
                          <div>Role</div>
                          <div className="text-center">Current Screening Status</div>
                        </div>
                      </div>

                      {/* Table Body */}
                      <div className="max-h-96 overflow-y-auto">
                        {filteredInProgress.map((app, index) => {
                          if (!app) return null;

                          return (
                            <div
                              key={`${app.studentEmail}-${app.company}-${app.role}-${index}`}
                              className="grid grid-cols-4 gap-4 px-4 py-3 text-sm border-b hover:bg-opacity-50 transition-colors"
                              style={{
                                backgroundColor: index % 2 === 0 ? 'var(--surface)' : 'var(--background)',
                                borderColor: 'var(--border)'
                              }}
                            >
                              {/* Student Column */}
                              <div className="flex items-center min-w-0">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs mr-3"
                                     style={{ backgroundColor: (selectedMetric?.color || 'var(--primary)') + '20', color: selectedMetric?.color || 'var(--primary)' }}>
                                  {(app.studentName || 'U').charAt(0).toUpperCase()}
                                </div>
                                <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }} title={app.studentName}>
                                  {app.studentName || 'Unknown'}
                                </span>
                              </div>

                              {/* Company Column */}
                              <div className="flex items-center min-w-0">
                                <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }} title={app.company}>
                                  {app.company || 'Unknown'}
                                </span>
                              </div>

                              {/* Role Column */}
                              <div className="flex items-center min-w-0">
                                <span className="truncate text-sm" style={{ color: 'var(--text-primary)' }} title={app.role}>
                                  {app.role || 'N/A'}
                                </span>
                              </div>

                              {/* Current Screening Status Column */}
                              <div className="flex items-center justify-center">
                                <span
                                  className="px-2 py-1 rounded-full text-xs font-medium"
                                  style={{
                                    backgroundColor: (app.statusColor || 'var(--text-secondary)') + '20',
                                    color: app.statusColor || 'var(--text-secondary)',
                                    border: `1px solid ${(app.statusColor || 'var(--text-secondary)')}30`
                                  }}
                                >
                                  {app.screeningStatus || 'Unknown'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Table Footer */}
                      {filteredInProgress.length > 0 && (
                        <div className="px-4 py-3 border-t text-sm" style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--background)',
                          color: 'var(--text-secondary)'
                        }}>
                          <div className="flex justify-between items-center">
                            <span>
                              Showing {filteredInProgress.length} of {inProgressData.length} in-progress applications
                              {inProgressSearchTerm && ` matching "${inProgressSearchTerm}"`}
                            </span>
                            <span className="text-xs">
                              Filter: {activeTab.replace('-', ' ')}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : (
              /* Default Modal for Other Metrics */
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Metric Value */}
                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                  <div className="text-center">
                    <div className="text-4xl font-bold mb-2" style={{ color: selectedMetric.color }}>
                      {selectedMetric.value}
                    </div>
                    {selectedMetric.trend && (
                      <div className="flex items-center justify-center space-x-2">
                        <span
                          className="text-sm font-medium"
                          style={{
                            color: selectedMetric.trend.startsWith('+') ? 'var(--success)' :
                                   selectedMetric.trend.startsWith('-') && selectedMetric.id !== 'avg-response-time' ? 'var(--error)' :
                                   'var(--success)'
                          }}
                        >
                          {selectedMetric.trend} from last month
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Details */}
                <div className="space-y-4">
                  <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Detailed Breakdown
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center py-2 px-3 rounded" style={{ backgroundColor: 'var(--background)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Current Period</span>
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedMetric.value}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 px-3 rounded" style={{ backgroundColor: 'var(--background)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Data Type Filter</span>
                      <span className="font-medium capitalize" style={{ color: 'var(--text-primary)' }}>{activeTab.replace('-', ' ')}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 px-3 rounded" style={{ backgroundColor: 'var(--background)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Last Updated</span>
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Just now</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Zero Applications Modal */}
      {showZeroAppsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto mx-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Companies with Zero Applications ({activeTab.replace('-', ' ')})
              </h2>
              <button
                onClick={() => setShowZeroAppsModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                style={{ ':hover': { backgroundColor: 'var(--background)' } }}
              >
                <XCircle className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              </button>
            </div>

            <div className="mb-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Companies with Zero Applications</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                    {companyBreakdownData[activeTab]?.companiesWithZeroApplications || 0}
                  </div>
                </div>
                <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                  <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Opportunities with Zero Applications</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                    {companyBreakdownData[activeTab]?.opportunitiesWithZeroApplications || 0}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Opportunities with Zero Applications (Company + Role)
              </h3>

              {companyBreakdownData[activeTab]?.sampleZeroApplicationOpportunities?.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {companyBreakdownData[activeTab].sampleZeroApplicationOpportunities.map((opportunity: string, index: number) => {
                    const [company, role] = opportunity.split('|');
                    return (
                      <div
                        key={index}
                        className="p-4 rounded-lg border hover:shadow-sm transition-shadow"
                        style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}
                      >
                        <div className="flex items-start space-x-3">
                          <Target className="w-5 h-5 mt-0.5" style={{ color: 'var(--accent)' }} />
                          <div className="flex-1">
                            <div className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
                              {company}
                            </div>
                            <div className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                              {role}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
                  No opportunities with zero applications found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Next Steps Awaited Modal */}
      {showNextStepsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-6xl w-full max-h-[80vh] overflow-y-auto mx-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Next Steps Awaited ({activeTab.replace('-', ' ')})
              </h2>
              <button
                onClick={() => setShowNextStepsModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                style={{ ':hover': { backgroundColor: 'var(--background)' } }}
              >
                <XCircle className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              </button>
            </div>

            <div className="mb-4">
              <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Applications Awaiting Next Steps</div>
                <div className="text-2xl font-bold" style={{ color: 'var(--warning)' }}>
                  {nextStepsAwaitedData[activeTab]?.count || 0}
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  Companies have shared applicant lists and are awaiting next steps
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Applications List
              </h3>

              {nextStepsAwaitedData[activeTab]?.applications?.length > 0 ? (
                <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  {/* Fixed Table Header */}
                  <div className="grid grid-cols-4 gap-4 p-4 font-semibold text-sm border-b" style={{
                    backgroundColor: 'var(--background)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)'
                  }}>
                    <div className="flex items-center space-x-2">
                      <Users className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                      <span>Student</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Building className="w-4 h-4" style={{ color: 'var(--golden-poppy)' }} />
                      <span>Company</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Trophy className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                      <span>Role</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <ArrowRight className="w-4 h-4" style={{ color: 'var(--warning)' }} />
                      <span>Screening Status</span>
                    </div>
                  </div>

                  {/* Scrollable Table Body */}
                  <div className="max-h-96 overflow-y-auto">
                    {nextStepsAwaitedData[activeTab].applications.map((application: any, index: number) => (
                      <div
                        key={application.id || index}
                        className="grid grid-cols-4 gap-4 p-4 border-b hover:bg-gray-50 transition-colors"
                        style={{
                          borderColor: 'var(--border)',
                          ':hover': { backgroundColor: 'var(--background)' }
                        }}
                      >
                        <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                          {application.student}
                        </div>
                        <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                          {application.company}
                        </div>
                        <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {application.role}
                        </div>
                        <div className="text-xs px-2 py-1 rounded inline-block" style={{
                          color: 'var(--warning)',
                          backgroundColor: 'var(--warning-bg)'
                        }}>
                          {application.currentScreeningStatus}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
                  No applications awaiting next steps found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CTC Analysis Modal */}
      {showCTCModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-7xl w-full max-h-[90vh] overflow-y-auto mx-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                CTC Analysis ({activeTab.replace('-', ' ')})
              </h2>
              <button
                onClick={() => setShowCTCModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                style={{ ':hover': { backgroundColor: 'var(--background)' } }}
              >
                <XCircle className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              </button>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Average CTC</div>
                <div className="text-2xl font-bold" style={{ color: 'var(--success)' }}>
                  {ctcAnalysisData[activeTab]?.averageCTC || '₹0L'}
                </div>
              </div>
              <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Accepted Offers</div>
                <div className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>
                  {ctcAnalysisData[activeTab]?.acceptedOffersCount || 0}
                </div>
              </div>
              <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Total Offers</div>
                <div className="text-2xl font-bold" style={{ color: 'var(--info)' }}>
                  {ctcAnalysisData[activeTab]?.totalOffersCount || 0}
                </div>
              </div>
            </div>

            {/* CTC Distribution Chart */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                CTC Distribution
              </h3>
              <div className="space-y-3">
                {ctcAnalysisData[activeTab]?.ctcDistribution?.map((range: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                    <div className="flex items-center space-x-3">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: 'var(--success)' }}></div>
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {range.label}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="flex-1 bg-gray-200 rounded-full h-2 min-w-[100px]">
                        <div
                          className="h-2 rounded-full"
                          style={{
                            backgroundColor: 'var(--success)',
                            width: `${(range.count / Math.max(...(ctcAnalysisData[activeTab]?.ctcDistribution?.map((r: any) => r.count) || [1]))) * 100}%`
                          }}
                        ></div>
                      </div>
                      <span className="font-bold min-w-[50px] text-right" style={{ color: 'var(--text-primary)' }}>
                        {range.count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Role Tag Breakdown Table */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                Statistics by Role Category
              </h3>

              {ctcAnalysisData[activeTab]?.roleTagBreakdown?.length > 0 ? (
                <div className="border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  {/* Table Header */}
                  <div className="grid grid-cols-6 gap-4 p-4 font-semibold text-sm border-b" style={{
                    backgroundColor: 'var(--background)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)'
                  }}>
                    <span>Role Category</span>
                    <span>Offers Count</span>
                    <span>Average CTC</span>
                    <span>Median CTC</span>
                    <span>Highest CTC</span>
                    <span>Lowest CTC</span>
                  </div>

                  {/* Table Body */}
                  <div className="max-h-64 overflow-y-auto">
                    {ctcAnalysisData[activeTab].roleTagBreakdown.map((role: any, index: number) => (
                      <div
                        key={index}
                        className="grid grid-cols-6 gap-4 p-4 border-b hover:bg-gray-50 transition-colors"
                        style={{
                          borderColor: 'var(--border)',
                          ':hover': { backgroundColor: 'var(--background)' }
                        }}
                      >
                        <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {role.roleTag}
                        </div>
                        <div className="text-center" style={{ color: 'var(--text-primary)' }}>
                          {role.offersCount}
                        </div>
                        <div className="font-semibold" style={{ color: 'var(--success)' }}>
                          {role.averageCTC}
                        </div>
                        <div style={{ color: 'var(--text-primary)' }}>
                          {role.medianCTC}
                        </div>
                        <div style={{ color: 'var(--text-primary)' }}>
                          {role.highestCTC}
                        </div>
                        <div style={{ color: 'var(--text-primary)' }}>
                          {role.lowestCTC}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
                  No CTC data available for analysis.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
              <div className="flex justify-between items-center">
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Data includes offers where Offered? = "Yes" • Average calculated from accepted offers only
                </div>
                <button
                  onClick={() => setShowCTCModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Student Status Distribution Modal */}
      {showStudentStatusModal && (<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-7xl w-full max-h-[90vh] overflow-y-auto mx-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Student Status Distribution ({effectiveTab.replace('-', ' ')})
              </h2>
              <button
                onClick={() => {
                  setShowStudentStatusModal(false);
                  setModalTabType(null);
                  setExpandedStudents(new Set());
                  setStudentSearchTerm('');
                  setStatusFilter('all');
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                style={{ ':hover': { backgroundColor: 'var(--background)' } }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {studentStatusDistributionData[effectiveTab]?.students ? (
              <div className="space-y-6">
                {/* Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg" style={{ backgroundColor: 'var(--background)' }}>
                  <div className="text-center">
                    <div className="text-2xl font-bold" style={{ color: 'var(--primary)' }}>
                      {studentStatusDistributionData[effectiveTab].students?.length || 0}
                    </div>
                    <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Total Students
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold" style={{ color: 'var(--info)' }}>
                      {studentStatusDistributionData[effectiveTab].lastUpdated ?
                        new Date(studentStatusDistributionData[effectiveTab].lastUpdated).toLocaleDateString() :
                        'Today'
                      }
                    </div>
                    <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Last Updated
                    </div>
                  </div>
                </div>

                {/* Search and Filter */}
                <div className="flex gap-4 mb-4">
                  {/* Search Bar */}
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="Search by student name or email..."
                      value={studentSearchTerm}
                      onChange={(e) => setStudentSearchTerm(e.target.value)}
                      className="w-full px-4 py-2 border rounded-lg"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--text-primary)'
                      }}
                    />
                  </div>

                  {/* Status Filter Dropdown */}
                  <div className="w-64">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full px-4 py-2 border rounded-lg"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--text-primary)'
                      }}
                    >
                      <option value="all">All Statuses</option>
                      {Array.from(new Set((studentStatusDistributionData[effectiveTab].students || []).map((s: any) => s.status)))
                        .sort()
                        .map((status: any) => (
                          <option key={status} value={status}>{status}</option>
                        ))
                      }
                    </select>
                  </div>
                </div>

                {/* Students Table with Expandable Rows */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: 'var(--background)' }}>
                        <th className="text-left p-3 font-medium w-12" style={{ color: 'var(--text-secondary)' }}></th>
                        <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Student</th>
                        <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Email</th>
                        <th className="text-left p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Status</th>
                        <th className="text-center p-3 font-medium" style={{ color: 'var(--text-secondary)' }}>Companies</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(studentStatusDistributionData[effectiveTab].students || [])
                        .filter((student: any) => {
                          // Apply search filter
                          const searchLower = studentSearchTerm.toLowerCase();
                          const matchesSearch = !studentSearchTerm ||
                            (student.name || '').toLowerCase().includes(searchLower) ||
                            (student.email || '').toLowerCase().includes(searchLower);

                          // Apply status filter
                          const matchesStatus = statusFilter === 'all' || student.status === statusFilter;

                          return matchesSearch && matchesStatus;
                        })
                        .map((student: any, index: number) => {
                        const isExpanded = expandedStudents.has(student.email || index.toString());

                        return (
                          <React.Fragment key={student.email || index}>
                            {/* Main Student Row */}
                            <tr
                              className="border-t hover:bg-opacity-5 hover:bg-gray-100 transition-colors cursor-pointer"
                              style={{ borderColor: 'var(--border)' }}
                              onClick={() => {
                                const newExpanded = new Set(expandedStudents);
                                const key = student.email || index.toString();
                                if (isExpanded) {
                                  newExpanded.delete(key);
                                } else {
                                  newExpanded.add(key);
                                }
                                setExpandedStudents(newExpanded);
                              }}
                            >
                              <td className="p-3">
                                <svg className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              </td>
                              <td className="p-3">
                                <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                                  {student.name || 'Unknown'}
                                </div>
                              </td>
                              <td className="p-3">
                                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                  {student.email || 'N/A'}
                                </div>
                              </td>
                              <td className="p-3">
                                <span
                                  className="px-3 py-1 rounded-full text-sm font-medium"
                                  style={{
                                    backgroundColor: student.statusColor + '20',
                                    color: student.statusColor || 'var(--text-primary)'
                                  }}
                                >
                                  {student.status || 'N/A'}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                                  {student.totalCompanies || 0}
                                </span>
                              </td>
                            </tr>

                            {/* Expanded Company Details */}
                            {isExpanded && (
                              <tr className="border-t" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background)' }}>
                                <td colSpan={5} className="p-4">
                                  {student.companies && student.companies.length > 0 ? (
                                    <div className="space-y-2">
                                      <h4 className="font-semibold text-sm mb-3" style={{ color: 'var(--text-primary)' }}>
                                        Company Details (sorted by most recent)
                                      </h4>
                                      <div className="grid gap-2">
                                        {student.companies.map((company: any, idx: number) => (
                                          <div
                                            key={idx}
                                            className="flex justify-between items-center p-3 rounded border"
                                            style={{
                                              backgroundColor: 'var(--surface)',
                                              borderColor: 'var(--border)'
                                            }}
                                          >
                                            <div className="flex-1">
                                              <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                                                {company.companyName || 'Unknown'}
                                              </div>
                                              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                                {company.type || 'N/A'} • {company.startDateTime || 'No date'}
                                              </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1">
                                              <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                                                {company.screeningStatus || 'N/A'}
                                              </span>
                                              {company.offered?.toLowerCase() === 'yes' && (
                                                <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: '#10b981', color: 'white' }}>
                                                  Offered
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-center py-4" style={{ color: 'var(--text-secondary)' }}>
                                      No companies
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
                <p>Loading student status distribution data...</p>
              </div>
            )}

            {/* Modal Footer */}
            <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
              <div className="flex justify-between items-center">
                <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Click on any student row to view detailed company information • Companies are sorted by most recent
                </div>
                <button
                  onClick={() => {
                    setShowStudentStatusModal(false);
                    setModalTabType(null);
                    setExpandedStudents(new Set());
                    setStudentSearchTerm('');
                    setStatusFilter('all');
                  }}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity Modal */}
      {showRecentActivityModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => {
            setShowRecentActivityModal(false);
            setRecentActivitySearch('');
          }}
        >
          <div
            className="rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col"
            style={{ backgroundColor: 'var(--surface)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                All Recent Activity
              </h2>
              <button
                onClick={() => {
                  setShowRecentActivityModal(false);
                  setRecentActivitySearch('');
                }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                style={{ color: 'var(--text-primary)' }}
              >
                Close
              </button>
            </div>

            {/* Search Bar */}
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search by student name, email, company, or role..."
                value={recentActivitySearch}
                onChange={(e) => setRecentActivitySearch(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)'
                }}
              />
            </div>

            {/* Activity List */}
            <div className="overflow-y-auto flex-1">
              <div className="space-y-3">
                {!overviewData?.recentActivity || overviewData.recentActivity.length === 0 ? (
                  <div className="flex items-center justify-center h-32">
                    <p style={{ color: 'var(--text-secondary)' }}>No recent activity</p>
                  </div>
                ) : (
                  overviewData.recentActivity
                    .filter((activity: any) => {
                      if (!recentActivitySearch) return true;
                      const searchLower = recentActivitySearch.toLowerCase();
                      return (
                        (activity.studentName || '').toLowerCase().includes(searchLower) ||
                        (activity.studentEmail || '').toLowerCase().includes(searchLower) ||
                        (activity.company || '').toLowerCase().includes(searchLower) ||
                        (activity.role || '').toLowerCase().includes(searchLower) ||
                        (activity.roleTag || '').toLowerCase().includes(searchLower) ||
                        (activity.rolePreferred1 || '').toLowerCase().includes(searchLower) ||
                        (activity.rolePreferred2 || '').toLowerCase().includes(searchLower)
                      );
                    })
                    .map((activity: any, index: number) => (
                      <div
                        key={`${activity.id}-${index}`}
                        className="flex items-start space-x-3 p-4 rounded-lg border"
                        style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}
                      >
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: 'var(--primary)20' }}
                        >
                          <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <div className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>
                              {activity.studentName}
                            </div>
                            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              {formatTimestamp(activity.timestamp)}
                            </div>
                          </div>
                          <div className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>
                            {activity.studentEmail}
                          </div>
                          {(activity.rolePreferred1 || activity.rolePreferred2) && (
                            <div className="text-xs mb-2 flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                              <span className="font-medium">Preferences:</span>
                              {activity.rolePreferred1 && (
                                <span className="px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--primary)10', color: 'var(--text-primary)' }}>
                                  {activity.rolePreferred1}
                                </span>
                              )}
                              {activity.rolePreferred2 && (
                                <span className="px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--primary)10', color: 'var(--text-primary)' }}>
                                  {activity.rolePreferred2}
                                </span>
                              )}
                            </div>
                          )}
                          <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                            <span className="font-semibold">{activity.company}</span>
                            <span style={{ color: 'var(--text-secondary)' }}> • </span>
                            <span>{activity.role}</span>
                            {activity.roleTag && (
                              <>
                                <span style={{ color: 'var(--text-secondary)' }}> • </span>
                                <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--primary)20', color: 'var(--primary)' }}>
                                  {activity.roleTag}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}