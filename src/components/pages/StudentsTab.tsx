import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  Download,
  Calendar,
  TrendingUp,
  Building2,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  FileText,
  Award,
  Target,
  Activity,
} from 'lucide-react';
import placementService from '@/services/placementService';

// Types
interface StudentApplication {
  id: string;
  company: string;
  role: string;
  roleTag?: string;
  status: string;
  ctc?: string;
  stipend?: string;
  appliedDate: string;
  lastUpdated: string;
  nextStep?: string;
  offerDetails?: {
    ctc?: string;
    joiningDate?: string;
    location?: string;
  };
}

interface Student {
  id: string;
  name: string;
  email: string;
  phone?: string;
  rollNumber?: string;
  branch?: string;
  cgpa?: string;
  batch?: string;
  currentStatus: 'Placed' | 'In Progress' | 'Not Placed' | 'Withdrawn';
  totalApplications: number;
  internshipApplications: number;
  fullTimeApplications: number;
  placedCompany?: string;
  placedRole?: string;
  placedCTC?: string;
  placedType?: 'Internship' | 'Full-time';
  applications: StudentApplication[];
  preferences?: {
    role1?: string;
    role2?: string;
    preferredLocations?: string[];
  };
  lastActive?: string;
}

type DataType = 'all' | 'internship' | 'full-time';
type TimeFilter = 'all' | 'today' | 'week' | 'month' | 'custom';
type SortField = 'name' | 'applications' | 'status' | 'lastActive';
type SortOrder = 'asc' | 'desc';

const StudentsTab: React.FC = () => {
  // Tab management
  const [activeTab, setActiveTab] = useState<DataType>('all');
  const [tabCounts, setTabCounts] = useState<Record<DataType, number>>({
    'all': 0,
    'internship': 0,
    'full-time': 0
  });

  // State management
  const [studentsData, setStudentsData] = useState<Record<DataType, Student[]>>({
    'all': [],
    'internship': [],
    'full-time': []
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [ctcRange, setCtcRange] = useState<{ min: string; max: string }>({ min: '', max: '' });
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [customDateRange, setCustomDateRange] = useState({ start: '', end: '' });

  // Tabs configuration
  const tabs = [
    { id: 'internship' as DataType, label: 'Internship', count: tabCounts.internship },
    { id: 'all' as DataType, label: 'All Details', count: tabCounts.all },
    { id: 'full-time' as DataType, label: 'Full-Time', count: tabCounts['full-time'] }
  ];

  // Get current tab's students
  const students = studentsData[activeTab] || [];

  // Fetch students data for all tabs
  useEffect(() => {
    fetchAllStudentsData();
  }, []);

  const fetchAllStudentsData = async () => {
    setLoading(true);
    try {
      console.log('📡 Fetching student data for all tabs from backend...');

      // Fetch data from all tabs
      const [allData, internshipData, fullTimeData] = await Promise.all([
        placementService.getFilteredData({ dataType: 'all' }),
        placementService.getFilteredData({ dataType: 'internship' }),
        placementService.getFilteredData({ dataType: 'full-time' })
      ]);

      console.log('✅ Raw data received:', { allData, internshipData, fullTimeData });

      // Process each tab's data
      const allStudents = processStudentData(allData);
      const internshipStudents = processStudentData(internshipData);
      const fullTimeStudents = processStudentData(fullTimeData);

      // Update state
      setStudentsData({
        'all': allStudents,
        'internship': internshipStudents,
        'full-time': fullTimeStudents
      });

      // Update tab counts
      setTabCounts({
        'all': allStudents.length,
        'internship': internshipStudents.length,
        'full-time': fullTimeStudents.length
      });

      console.log(`✅ Processed students - All: ${allStudents.length}, Internship: ${internshipStudents.length}, Full-time: ${fullTimeStudents.length}`);
    } catch (error) {
      console.error('❌ Error fetching students:', error);
      setStudentsData({
        'all': [],
        'internship': [],
        'full-time': []
      });
    } finally {
      setLoading(false);
    }
  };

  const processStudentData = (data: any[]): Student[] => {
    if (!data || !Array.isArray(data)) return [];

    // Process and combine data by student
    const studentMap = new Map<string, Student>();

    // Helper function to determine student status
    // Uses the same logic as Overview page
    const determineStatus = (applications: StudentApplication[], rawRecords: any[]): Student['currentStatus'] => {
      // Check if student has any offered/accepted applications
      const hasOffered = applications.some(app =>
        app.status?.toLowerCase().includes('offer') ||
        app.status?.toLowerCase().includes('selected')
      );
      if (hasOffered) return 'Placed';

      // Check if student has any "In Progress" applications
      // In Progress = Screening Status matches "Open - Round N" (same as Overview page)
      const hasInProgress = rawRecords.some(record => {
        const screeningStatus = record.screeningStatus || record['Screening Status'] || '';
        return /^Open - Round \d+$/i.test(screeningStatus);
      });
      if (hasInProgress) return 'In Progress';

      // Check if student has withdrawn from all applications
      const hasWithdrawn = applications.every(app =>
        app.status?.toLowerCase().includes('withdrawn')
      );
      if (hasWithdrawn) return 'Withdrawn';

      return 'Not Placed';
    };

    // Helper function to determine next step from rounds
    const determineNextStep = (raw: any): string | undefined => {
      const rounds = [
        { name: 'Screening', value: raw.screeningStatus },
        { name: 'Assignment', value: raw['Assignment Status'] },
        { name: 'Round 1', value: raw.round1 },
        { name: 'Round 2', value: raw.round2 },
        { name: 'Round 3', value: raw.round3 },
        { name: 'Round 4', value: raw.round4 },
        { name: 'Round 5', value: raw.round5 },
        { name: 'Round 6', value: raw.round6 },
      ];

      // Find first pending/upcoming round
      for (const round of rounds) {
        if (round.value && !['Cleared', 'Passed', 'Done', 'Completed'].some(s =>
          round.value.toLowerCase().includes(s.toLowerCase())
        )) {
          return round.name;
        }
      }

      return undefined;
    };

    // Track raw records per student for status determination
    const studentRawRecords = new Map<string, any[]>();

    // Process all data from the spreadsheet
    data.forEach((record: any) => {
          // Use the mapped fields from backend response
          const email = record.email;
          const name = record.student || email?.split('@')[0] || 'Unknown';

          if (!email) return; // Skip records without email

          // Get raw record for additional fields
          const raw = record._rawRecord || record;

          // Track raw records for this student
          if (!studentRawRecords.has(email)) {
            studentRawRecords.set(email, []);
          }
          studentRawRecords.get(email)!.push(raw);

          if (!studentMap.has(email)) {
            studentMap.set(email, {
              id: email,
              name: name,
              email: email,
              phone: raw['Contact Number'] || raw.phone,
              rollNumber: raw['Roll No'] || raw.rollNo,
              branch: raw.Branch || raw.branch,
              cgpa: undefined, // Removed CGPA
              batch: record.batch || raw.Batch,
              currentStatus: 'Not Placed', // Will be updated
              totalApplications: 0,
              internshipApplications: 0,
              fullTimeApplications: 0,
              applications: [],
              preferences: {
                // These come from Student Data sheet via backend
                role1: raw['Role Preferred 1'] || raw.rolePreferred1 || record.rolePreferred1,
                role2: raw['Role Preferred 2'] || raw.rolePreferred2 || record.rolePreferred2,
                preferredLocations: raw.preferredLocations ?
                  raw.preferredLocations.split(',').map((l: string) => l.trim()) :
                  []
              },
              lastActive: record.appliedDate || new Date().toISOString()
            });
          }

          const student = studentMap.get(email)!;

          // Add application using backend mapped fields
          const application: StudentApplication = {
            id: `${email}-${record.company}-${Date.now()}`,
            company: record.company || 'Unknown Company',
            role: record.role || 'Unknown Role',
            roleTag: record.type,
            status: record.status || 'Applied',
            ctc: record.ctc,
            stipend: raw.Stipend || raw.stipend,
            appliedDate: record.appliedDate || '',
            lastUpdated: record.appliedDate || '',
            nextStep: determineNextStep(raw),
            offerDetails: record.ctc ? {
              ctc: record.ctc,
              joiningDate: raw['Start Date'],
              location: raw.Location
            } : undefined
          };

          student.applications.push(application);
          student.totalApplications++;

          // Count internship vs full-time
          const roleType = (record.type || '').toLowerCase();
          if (roleType.includes('internship') || roleType.includes('intern')) {
            student.internshipApplications++;
          } else if (roleType.includes('full') || roleType.includes('fte') || roleType.includes('full-time')) {
            student.fullTimeApplications++;
          }

          // Update placement info if offered/accepted
          const status = (record.status || '').toLowerCase();
          if (status.includes('offer') || status.includes('selected')) {
            student.placedCompany = record.company;
            student.placedRole = record.role;
            student.placedCTC = record.ctc;
            student.placedType = roleType.includes('internship') ? 'Internship' : 'Full-time';
          }
    });

    // Update student statuses based on applications and raw records
    studentMap.forEach(student => {
      const rawRecords = studentRawRecords.get(student.email) || [];
      student.currentStatus = determineStatus(student.applications, rawRecords);
    });

    return Array.from(studentMap.values());
  };

  // Get unique companies for filter (used in dropdown)
  const uniqueCompanies = useMemo(() => {
    const companies = new Set<string>();
    students.forEach(student => {
      student.applications.forEach(app => companies.add(app.company));
    });
    return Array.from(companies).sort();
  }, [students]);

  // Filter students based on all criteria
  const filteredStudents = useMemo(() => {
    let filtered = [...students];

    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(student =>
        student.name.toLowerCase().includes(search) ||
        student.email.toLowerCase().includes(search) ||
        student.rollNumber?.toLowerCase().includes(search) ||
        student.phone?.includes(search)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(student => student.currentStatus === statusFilter);
    }

    // Company filter
    if (companyFilter !== 'all') {
      filtered = filtered.filter(student =>
        student.applications.some(app => app.company === companyFilter)
      );
    }

    // CTC range filter
    if (ctcRange.min || ctcRange.max) {
      filtered = filtered.filter(student => {
        if (!student.placedCTC) return false;
        const ctc = parseFloat(student.placedCTC.split(' ')[0]);
        const min = ctcRange.min ? parseFloat(ctcRange.min) : 0;
        const max = ctcRange.max ? parseFloat(ctcRange.max) : Infinity;
        return ctc >= min && ctc <= max;
      });
    }

    // Time filter
    if (timeFilter !== 'all') {
      const now = new Date();
      const filterDate = (dateStr: string) => {
        const date = new Date(dateStr);
        switch (timeFilter) {
          case 'today':
            return date.toDateString() === now.toDateString();
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return date >= weekAgo;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            return date >= monthAgo;
          case 'custom':
            if (!customDateRange.start || !customDateRange.end) return true;
            const start = new Date(customDateRange.start);
            const end = new Date(customDateRange.end);
            return date >= start && date <= end;
          default:
            return true;
        }
      };

      filtered = filtered.filter(student =>
        student.applications.some(app => filterDate(app.lastUpdated))
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let aVal: any, bVal: any;

      switch (sortField) {
        case 'name':
          aVal = a.name;
          bVal = b.name;
          break;
        case 'applications':
          aVal = a.totalApplications;
          bVal = b.totalApplications;
          break;
        case 'status':
          aVal = a.currentStatus;
          bVal = b.currentStatus;
          break;
        case 'lastActive':
          aVal = new Date(a.lastActive || 0).getTime();
          bVal = new Date(b.lastActive || 0).getTime();
          break;
        default:
          return 0;
      }

      if (typeof aVal === 'string') {
        return sortOrder === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    });

    return filtered;
  }, [students, searchTerm, statusFilter, companyFilter, ctcRange, timeFilter, customDateRange, sortField, sortOrder]);

  // Statistics
  const stats = useMemo(() => {
    const total = filteredStudents.length;
    const placed = filteredStudents.filter(s => s.currentStatus === 'Placed').length;
    const inProgress = filteredStudents.filter(s => s.currentStatus === 'In Progress').length;
    const avgApplications = total > 0
      ? (filteredStudents.reduce((sum, s) => sum + s.totalApplications, 0) / total).toFixed(1)
      : '0';
    const withPreferences = filteredStudents.filter(s => s.preferences?.role1 || s.preferences?.role2).length;

    return { total, placed, inProgress, avgApplications, withPreferences };
  }, [filteredStudents]);

  // Export to CSV
  const exportToCSV = () => {
    const headers = [
      'Name', 'Email', 'Phone', 'Roll Number', 'Branch', 'CGPA', 'Batch',
      'Status', 'Total Applications', 'Placed Company', 'Placed Role', 'CTC'
    ];

    const rows = filteredStudents.map(student => [
      student.name,
      student.email,
      student.phone || '',
      student.rollNumber || '',
      student.branch || '',
      student.cgpa || '',
      student.batch || '',
      student.currentStatus,
      student.totalApplications,
      student.placedCompany || '',
      student.placedRole || '',
      student.placedCTC || ''
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `students-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Toggle sort
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Get status color
  const getStatusStyle = (status: Student['currentStatus']) => {
    switch (status) {
      case 'Placed':
        return { backgroundColor: 'var(--success-light)', color: 'var(--success-dark)', borderColor: 'var(--success)' };
      case 'In Progress':
        return { backgroundColor: 'var(--info-light)', color: 'var(--info-dark)', borderColor: 'var(--info)' };
      case 'Not Placed':
        return { backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', borderColor: 'var(--border)' };
      case 'Withdrawn':
        return { backgroundColor: 'var(--error-light)', color: 'var(--error)', borderColor: 'var(--error)' };
      default:
        return { backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', borderColor: 'var(--border)' };
    }
  };

  const getStatusIcon = (status: Student['currentStatus']) => {
    switch (status) {
      case 'Placed':
        return <CheckCircle className="w-4 h-4" />;
      case 'In Progress':
        return <Clock className="w-4 h-4" />;
      case 'Not Placed':
        return <AlertCircle className="w-4 h-4" />;
      case 'Withdrawn':
        return <XCircle className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="w-8 h-8 animate-spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex-1 px-4 py-3 rounded-md font-medium transition-all duration-200 relative"
            style={{
              backgroundColor: activeTab === tab.id ? 'var(--primary)' : 'transparent',
              color: activeTab === tab.id ? 'white' : 'var(--text-primary)',
            }}
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              {tab.label}
              <span
                className="px-2 py-0.5 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: activeTab === tab.id ? 'rgba(255,255,255,0.2)' : 'var(--primary-20)',
                  color: activeTab === tab.id ? 'white' : 'var(--primary)',
                }}
              >
                {tab.count}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Total Students</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stats.total}</p>
            </div>
            <Users className="w-8 h-8" style={{ color: 'var(--primary)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Placed</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--success)' }}>{stats.placed}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {((stats.placed / stats.total) * 100).toFixed(1)}%
              </p>
            </div>
            <CheckCircle className="w-8 h-8" style={{ color: 'var(--success)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>In Progress</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--info)' }}>{stats.inProgress}</p>
            </div>
            <Clock className="w-8 h-8" style={{ color: 'var(--info)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Avg Applications</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stats.avgApplications}</p>
            </div>
            <Briefcase className="w-8 h-8" style={{ color: 'var(--primary)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>With Preferences</p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stats.withPreferences}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {((stats.withPreferences / stats.total) * 100).toFixed(0)}%
              </p>
            </div>
            <Target className="w-8 h-8" style={{ color: 'var(--primary)', opacity: 0.6 }} />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="p-6 rounded-lg border space-y-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
        {/* Search and Action Buttons */}
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
            <input
              type="text"
              placeholder="Search by name, email, roll number, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-md border outline-none focus:ring-2"
              style={{
                backgroundColor: 'var(--background)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 rounded-md border transition-colors"
              style={{
                backgroundColor: showFilters ? 'var(--primary)' : 'var(--background)',
                color: showFilters ? 'white' : 'var(--text-primary)',
                borderColor: 'var(--border)',
              }}
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>

            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 rounded-md border transition-colors hover:bg-opacity-80"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'white',
                borderColor: 'var(--primary)',
              }}
            >
              <Download className="w-4 h-4" />
              Export
            </button>

            <button
              onClick={fetchAllStudentsData}
              className="flex items-center gap-2 px-4 py-2 rounded-md border transition-colors"
              style={{
                backgroundColor: 'var(--background)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            {/* Time Filter */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                Time Period
              </label>
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
                className="w-full px-3 py-2 rounded-md border outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--background)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-md border outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--background)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="all">All Statuses</option>
                <option value="Placed">Placed</option>
                <option value="In Progress">In Progress</option>
                <option value="Not Placed">Not Placed</option>
                <option value="Withdrawn">Withdrawn</option>
              </select>
            </div>

            {/* Company Filter */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                Company
              </label>
              <select
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-md border outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--background)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="all">All Companies</option>
                {uniqueCompanies.map(company => (
                  <option key={company} value={company}>{company}</option>
                ))}
              </select>
            </div>

            {/* CTC Range */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                CTC Range (LPA)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={ctcRange.min}
                  onChange={(e) => setCtcRange({ ...ctcRange, min: e.target.value })}
                  className="w-1/2 px-3 py-2 rounded-md border outline-none focus:ring-2"
                  style={{
                    backgroundColor: 'var(--background)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',
                  }}
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={ctcRange.max}
                  onChange={(e) => setCtcRange({ ...ctcRange, max: e.target.value })}
                  className="w-1/2 px-3 py-2 rounded-md border outline-none focus:ring-2"
                  style={{
                    backgroundColor: 'var(--background)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            {/* Custom Date Range */}
            {timeFilter === 'custom' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={customDateRange.start}
                    onChange={(e) => setCustomDateRange({ ...customDateRange, start: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border outline-none focus:ring-2"
                    style={{
                      backgroundColor: 'var(--background)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                    End Date
                  </label>
                  <input
                    type="date"
                    value={customDateRange.end}
                    onChange={(e) => setCustomDateRange({ ...customDateRange, end: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border outline-none focus:ring-2"
                    style={{
                      backgroundColor: 'var(--background)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Students Table */}
      <div className="rounded-lg border overflow-hidden" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto scroll-smooth">
          <table className="w-full">
            <thead className="sticky top-0 z-10 border-b" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
              <tr>
                <th
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center gap-2">
                    Student
                    {sortField === 'name' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Batch/Branch
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Role Preferences
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('status')}
                >
                  <div className="flex items-center gap-2">
                    Status
                    {sortField === 'status' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:bg-opacity-80"
                  onClick={() => handleSort('applications')}
                >
                  <div className="flex items-center gap-2">
                    Applications
                    {sortField === 'applications' && (
                      sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Placement Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Users className="w-12 h-12 mb-4" style={{ color: 'var(--text-secondary)', opacity: 0.5 }} />
                      <p className="text-lg font-medium" style={{ color: 'var(--text-secondary)' }}>
                        No students found
                      </p>
                      <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
                        Try adjusting your filters or search criteria
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-opacity-50 transition-colors cursor-pointer"
                    style={{ backgroundColor: 'var(--surface)' }}
                    onClick={() => setSelectedStudent(student)}
                  >
                    {/* Student Info */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {student.name}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {student.rollNumber} • {student.email}
                        </div>
                      </div>
                    </td>

                    {/* Batch/Branch */}
                    <td className="px-6 py-4">
                      <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                        {student.batch} • {student.branch}
                      </div>
                    </td>

                    {/* Role Preferences */}
                    <td className="px-6 py-4">
                      <div className="flex gap-1.5 flex-wrap">
                        {student.preferences?.role1 && (
                          <span className="px-3 py-1.5 rounded-md text-xs font-semibold" style={{ backgroundColor: 'var(--primary)', color: 'white' }}>
                            {student.preferences.role1}
                          </span>
                        )}
                        {student.preferences?.role2 && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium border" style={{ borderColor: 'var(--primary)', color: 'var(--primary)', backgroundColor: 'transparent' }}>
                            {student.preferences.role2}
                          </span>
                        )}
                        {!student.preferences?.role1 && !student.preferences?.role2 && (
                          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>No preferences</span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border"
                        style={getStatusStyle(student.currentStatus)}
                      >
                        {getStatusIcon(student.currentStatus)}
                        {student.currentStatus}
                      </span>
                    </td>

                    {/* Applications */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          Total: {student.totalApplications}
                        </div>
                        <div className="flex gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <span>Int: {student.internshipApplications}</span>
                          <span>•</span>
                          <span>FT: {student.fullTimeApplications}</span>
                        </div>
                      </div>
                    </td>

                    {/* Placement Details */}
                    <td className="px-6 py-4">
                      {student.placedCompany ? (
                        <div className="space-y-1">
                          <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                            {student.placedCompany}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            {student.placedRole}
                          </div>
                          <div className="text-xs font-medium" style={{ color: 'var(--success)' }}>
                            {student.placedCTC}
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                          Not Placed
                        </span>
                      )}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto relative"
            style={{ backgroundColor: 'var(--surface)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header - Sticky */}
            <div className="sticky top-0 z-20 p-6 border-b flex items-center justify-between backdrop-blur-sm" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
              <div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {selectedStudent.name}
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {selectedStudent.email}
                </p>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="p-2 rounded-md hover:bg-opacity-10 transition-colors"
                style={{ backgroundColor: 'var(--background)' }}
              >
                <X className="w-6 h-6" style={{ color: 'var(--text-primary)' }} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Student Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Roll Number</p>
                      <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedStudent.rollNumber}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <Award className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>CGPA</p>
                      <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedStudent.cgpa}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Branch</p>
                      <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedStudent.branch}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Phone</p>
                      <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedStudent.phone}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Batch</p>
                      <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedStudent.batch}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <Activity className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Status</p>
                      <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedStudent.currentStatus}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Preferences */}
              {selectedStudent.preferences && (
                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}>
                  <h3 className="font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Target className="w-5 h-5" />
                    Preferences
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Preferred Roles</p>
                      <div className="flex gap-2">
                        {selectedStudent.preferences.role1 && (
                          <span className="px-3 py-1 rounded-full text-sm" style={{ backgroundColor: 'var(--primary-20)', color: 'var(--primary)' }}>
                            {selectedStudent.preferences.role1}
                          </span>
                        )}
                        {selectedStudent.preferences.role2 && (
                          <span className="px-3 py-1 rounded-full text-sm" style={{ backgroundColor: 'var(--primary-20)', color: 'var(--primary)' }}>
                            {selectedStudent.preferences.role2}
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Preferred Locations</p>
                      <div className="flex gap-2 flex-wrap">
                        {selectedStudent.preferences.preferredLocations?.map((loc, i) => (
                          <span key={i} className="px-3 py-1 rounded-full text-sm" style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}>
                            <MapPin className="w-3 h-3 inline mr-1" />
                            {loc}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Placement Summary */}
              {selectedStudent.placedCompany && (
                <div className="p-4 rounded-lg border" style={{ backgroundColor: 'var(--success-light)', borderColor: 'var(--success)' }}>
                  <h3 className="font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--success-dark)' }}>
                    <CheckCircle className="w-5 h-5" />
                    Placement Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs" style={{ color: 'var(--success)' }}>Company</p>
                      <p className="font-medium" style={{ color: 'var(--success-dark)' }}>{selectedStudent.placedCompany}</p>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--success)' }}>Role</p>
                      <p className="font-medium" style={{ color: 'var(--success-dark)' }}>{selectedStudent.placedRole}</p>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--success)' }}>CTC</p>
                      <p className="font-medium" style={{ color: 'var(--success-dark)' }}>{selectedStudent.placedCTC}</p>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--success)' }}>Type</p>
                      <p className="font-medium" style={{ color: 'var(--success-dark)' }}>{selectedStudent.placedType}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Applications */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <Briefcase className="w-5 h-5" />
                  All Applications ({selectedStudent.applications.length})
                </h3>
                <div className="space-y-3">
                  {selectedStudent.applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 rounded-lg border hover:shadow-md transition-shadow"
                      style={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)' }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Building2 className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                            <h4 className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
                              {app.company}
                            </h4>
                            {app.roleTag && (
                              <span className="px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: 'var(--primary-20)', color: 'var(--primary)' }}>
                                {app.roleTag}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                            <div>
                              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Role</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{app.role}</p>
                            </div>
                            <div>
                              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Status</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{app.status}</p>
                            </div>
                            {app.ctc && (
                              <div>
                                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>CTC</p>
                                <p className="font-medium" style={{ color: 'var(--success)' }}>{app.ctc}</p>
                              </div>
                            )}
                            <div>
                              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Applied On</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{app.appliedDate}</p>
                            </div>
                          </div>

                          {app.nextStep && (
                            <div className="mt-3 p-2 rounded-md" style={{ backgroundColor: 'var(--primary-10)' }}>
                              <p className="text-sm" style={{ color: 'var(--primary)' }}>
                                <Clock className="w-4 h-4 inline mr-1" />
                                Next: {app.nextStep}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentsTab;
