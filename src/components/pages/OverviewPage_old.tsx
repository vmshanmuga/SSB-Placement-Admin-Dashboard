import { useState, useEffect } from 'react';
import {
  Users,
  Building2,
  TrendingUp,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  BarChart3,
  Eye,
  Filter,
  Calendar,
  MapPin,
  RefreshCw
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

interface StudentData {
  name: string;
  email: string;
  company: string;
  status: string;
  type: string;
  appliedDate: string;
  location?: string;
}

type DataType = 'all' | 'internship' | 'full-time';

export default function OverviewPage() {
  const [activeTab, setActiveTab] = useState<DataType>('all');
  const [selectedMetric, setSelectedMetric] = useState<MetricCard | null>(null);
  const [overviewData, setOverviewData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const tabs = [
    { id: 'internship' as DataType, label: 'Internship', count: overviewData?.metrics?.internshipCount || 0 },
    { id: 'all' as DataType, label: 'All Details', count: overviewData?.totalRecords || 0 },
    { id: 'full-time' as DataType, label: 'Full-Time', count: overviewData?.metrics?.fullTimeCount || 0 }
  ];

  // Load data on component mount and when tab changes
  useEffect(() => {
    loadOverviewData();
  }, [activeTab]);

  const loadOverviewData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log(`Loading overview data for tab: ${activeTab}`);

      const data = await placementService.getOverviewData(activeTab);
      setOverviewData(data);
      console.log('Overview data loaded:', data);
    } catch (err) {
      console.error('Failed to load overview data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadOverviewData();
    setRefreshing(false);
  };

  const handleTabChange = (tabId: DataType) => {
    setActiveTab(tabId);
  };

  const getMetricCards = (): MetricCard[] => {
    if (!overviewData?.metrics) {
      return [
        { id: 'total-applications', title: 'Total Applications', value: '...', icon: Users, color: 'var(--primary)', description: 'Loading...' },
        { id: 'unique-companies', title: 'Unique Companies', value: '...', icon: Building2, color: 'var(--golden-poppy)', description: 'Loading...' },
        { id: 'offered', title: 'Offered', value: '...', icon: CheckCircle, color: 'var(--success)', description: 'Loading...' },
        { id: 'in-progress', title: 'In Progress', value: '...', icon: Clock, color: 'var(--warning)', description: 'Loading...' },
        { id: 'rejected', title: 'Rejected', value: '...', icon: XCircle, color: 'var(--error)', description: 'Loading...' },
        { id: 'on-hold', title: 'On Hold', value: '...', icon: AlertCircle, color: 'var(--info)', description: 'Loading...' },
        { id: 'conversion-rate', title: 'Conversion Rate', value: '...', icon: TrendingUp, color: 'var(--success)', description: 'Loading...' },
        { id: 'avg-response-time', title: 'Avg Response Time', value: '...', icon: BarChart3, color: 'var(--info)', description: 'Loading...' }
      ];
    }

    const metrics = overviewData.metrics;

    return [
      {
        id: 'total-applications',
        title: 'Total Applications',
        value: metrics.totalApplications?.toString() || '0',
        icon: Users,
        color: 'var(--primary)',
        trend: '+12%',
        description: 'Total number of placement applications submitted by students'
      },
      {
        id: 'unique-companies',
        title: 'Unique Companies',
        value: metrics.uniqueCompanies?.toString() || '0',
        icon: Building2,
        color: 'var(--golden-poppy)',
        trend: '+5%',
        description: 'Number of different companies students have applied to'
      },
      {
        id: 'offered',
        title: 'Offered',
        value: metrics.offered?.toString() || '0',
        icon: CheckCircle,
        color: 'var(--success)',
        trend: '+8%',
        description: 'Students who have received job offers'
      },
      {
        id: 'in-progress',
        title: 'In Progress',
        value: metrics.inProgress?.toString() || '0',
        icon: Clock,
        color: 'var(--warning)',
        trend: '-3%',
        description: 'Applications currently being processed by companies'
      },
      {
        id: 'rejected',
        title: 'Rejected',
        value: metrics.rejected?.toString() || '0',
        icon: XCircle,
        color: 'var(--error)',
        trend: '+2%',
        description: 'Applications that were not successful'
      },
      {
        id: 'on-hold',
        title: 'On Hold',
        value: metrics.onHold?.toString() || '0',
        icon: AlertCircle,
        color: 'var(--info)',
        trend: '0%',
        description: 'Applications temporarily paused by companies'
      },
      {
        id: 'conversion-rate',
        title: 'Conversion Rate',
        value: metrics.conversionRate || '0%',
        icon: TrendingUp,
        color: 'var(--success)',
        trend: '+3%',
        description: 'Percentage of applications that resulted in offers'
      },
      {
        id: 'avg-response-time',
        title: 'Avg Response Time',
        value: metrics.avgResponseTime || '0 days',
        icon: BarChart3,
        color: 'var(--info)',
        trend: '-2 days',
        description: 'Average time companies take to respond to applications'
      }
    ];
  };

  const metricCards = getMetricCards();

  const handleMetricClick = (metric: MetricCard) => {
    setSelectedMetric(metric);
  };

  const closeModal = () => {
    setSelectedMetric(null);
  };

  const getFilteredData = () => {
    if (!overviewData?.recentActivity) {
      return [];
    }

    return overviewData.recentActivity.slice(0, 5).map((activity: any) => ({
      name: activity.studentName,
      email: activity.studentEmail,
      company: activity.company,
      status: activity.status.toUpperCase(),
      type: activity.type,
      appliedDate: activity.timestamp,
      location: activity.location || 'Remote'
    }));
  };

  const getStatusData = () => {
    if (!overviewData?.chartData?.statusDistribution) {
      return [
        { label: 'Loading...', value: 0, color: 'var(--success)', percentage: '0%' }
      ];
    }

    const statusData = overviewData.chartData.statusDistribution;
    const total = Object.values(statusData).reduce((sum: number, val: any) => sum + (val || 0), 0);

    return [
      { label: 'Offered', value: statusData.offered || 0, color: 'var(--success)', percentage: total > 0 ? `${Math.round(((statusData.offered || 0) / total) * 100)}%` : '0%' },
      { label: 'In Progress', value: statusData.inprogress || 0, color: 'var(--warning)', percentage: total > 0 ? `${Math.round(((statusData.inprogress || 0) / total) * 100)}%` : '0%' },
      { label: 'Rejected', value: statusData.rejected || 0, color: 'var(--error)', percentage: total > 0 ? `${Math.round(((statusData.rejected || 0) / total) * 100)}%` : '0%' },
      { label: 'On Hold', value: statusData.onhold || 0, color: 'var(--info)', percentage: total > 0 ? `${Math.round(((statusData.onhold || 0) / total) * 100)}%` : '0%' },
      { label: 'Applied', value: statusData.applied || 0, color: 'var(--golden-poppy)', percentage: total > 0 ? `${Math.round(((statusData.applied || 0) / total) * 100)}%` : '0%' }
    ].filter(item => item.value > 0);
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
        <div className="flex space-x-1 p-1 rounded-lg" style={{ backgroundColor: 'var(--surface)' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              disabled={loading}
              className={`flex-1 px-4 py-3 rounded-md font-medium transition-all duration-200 flex items-center justify-center space-x-2 disabled:opacity-50`}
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
      </div>

      {/* 8 Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              onClick={() => handleMetricClick(card)}
              className="p-6 rounded-lg border cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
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
        })}
      </div>

      {/* Modal for Metric Details */}
      {selectedMetric && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={closeModal}
        >
          <div
            className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto"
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

            {/* Sample Data Table */}
            <div className="mt-6">
              <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                Recent Entries
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                      <th className="text-left py-3 px-4" style={{ color: 'var(--text-secondary)' }}>Student</th>
                      <th className="text-left py-3 px-4" style={{ color: 'var(--text-secondary)' }}>Company</th>
                      <th className="text-left py-3 px-4" style={{ color: 'var(--text-secondary)' }}>Status</th>
                      <th className="text-left py-3 px-4" style={{ color: 'var(--text-secondary)' }}>Type</th>
                      <th className="text-left py-3 px-4" style={{ color: 'var(--text-secondary)' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredData().slice(0, 5).map((item, index) => (
                      <tr key={index} className="border-b hover:bg-opacity-50" style={{ borderColor: 'var(--border)' }}>
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-medium" style={{ color: 'var(--text-primary)' }}>{item.name}</div>
                            <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{item.email}</div>
                          </div>
                        </td>
                        <td className="py-3 px-4" style={{ color: 'var(--text-primary)' }}>{item.company}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            item.status === 'OFFERED' ? 'bg-green-100 text-green-800' :
                            item.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-800' :
                            item.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {item.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4" style={{ color: 'var(--text-primary)' }}>{item.type}</td>
                        <td className="py-3 px-4" style={{ color: 'var(--text-secondary)' }}>{item.appliedDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Status Distribution Chart */}
        <div className="lg:col-span-2 p-6 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Status Distribution
            </h3>
            <button className="text-sm px-3 py-1 rounded-md" style={{ backgroundColor: 'var(--background)', color: 'var(--text-secondary)' }}>
              View Details
            </button>
          </div>
          <div className="h-64">
            <div className="grid grid-cols-2 gap-4 h-full">
              {/* Donut Chart Representation */}
              <div className="flex items-center justify-center">
                <div className="relative w-32 h-32">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `conic-gradient(
                        var(--success) 0deg 72deg,
                        var(--warning) 72deg 144deg,
                        var(--error) 144deg 180deg,
                        var(--info) 180deg 216deg,
                        var(--golden-poppy) 216deg 360deg
                      )`
                    }}
                  />
                  <div
                    className="absolute inset-4 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: 'var(--background)' }}
                  >
                    <div className="text-center">
                      <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>156</div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Total</div>
                    </div>
                  </div>
                </div>
              </div>
              {/* Legend */}
              <div className="flex flex-col justify-center space-y-3">
                {getStatusData().map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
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
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="p-6 rounded-lg border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Conversion Funnel
            </h3>
            <Eye className="w-4 h-4 cursor-pointer" style={{ color: 'var(--text-secondary)' }} />
          </div>
          <div className="space-y-4 h-64 flex flex-col justify-center">
            {getFunnelData().map((step, index) => (
              <div key={index} className="relative">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {step.label}
                  </span>
                  <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {step.value}
                  </span>
                </div>
                <div
                  className="h-6 rounded-full relative overflow-hidden"
                  style={{ backgroundColor: 'var(--background)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: step.width,
                      backgroundColor: step.color,
                      background: `linear-gradient(90deg, ${step.color}, ${step.color}dd)`
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs font-medium text-white mix-blend-difference">
                      {Math.round((step.value / 156) * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Type Distribution and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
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
              overviewData.recentActivity.slice(0, 5).map((activity: any) => {
                const getActivityIcon = (status: string) => {
                  switch (status.toLowerCase()) {
                    case 'offered': return CheckCircle;
                    case 'rejected': return XCircle;
                    case 'inprogress': return Clock;
                    case 'onhold': return AlertCircle;
                    default: return Users;
                  }
                };

                const getActivityColor = (status: string) => {
                  switch (status.toLowerCase()) {
                    case 'offered': return 'var(--success)';
                    case 'rejected': return 'var(--error)';
                    case 'inprogress': return 'var(--warning)';
                    case 'onhold': return 'var(--info)';
                    default: return 'var(--primary)';
                  }
                };

                const getActivityAction = (status: string) => {
                  switch (status.toLowerCase()) {
                    case 'offered': return 'received offer from';
                    case 'rejected': return 'was rejected by';
                    case 'inprogress': return 'interview in progress with';
                    case 'onhold': return 'application on hold at';
                    default: return 'applied to';
                  }
                };

                const getTimeAgo = (timestamp: string) => {
                  try {
                    const date = new Date(timestamp);
                    const now = new Date();
                    const diffMs = now.getTime() - date.getTime();
                    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

                    if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                    if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                    return 'Just now';
                  } catch {
                    return 'Recently';
                  }
                };

                const Icon = getActivityIcon(activity.status);
                return (
                  <div
                    key={activity.id}
                    className="flex items-start space-x-3 p-3 rounded-lg hover:bg-opacity-50 cursor-pointer transition-colors"
                    style={{ backgroundColor: 'var(--background)' }}
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: getActivityColor(activity.status) + '20' }}
                    >
                      <Icon className="w-4 h-4" style={{ color: getActivityColor(activity.status) }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm">
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {activity.studentName}
                        </span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {' '}{getActivityAction(activity.status)}{' '}
                        </span>
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {activity.company}
                        </span>
                      </div>
                      <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {getTimeAgo(activity.timestamp)}
                      </div>
                    </div>
                  </div>
                );
              })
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
      </div>
    </div>
  );
}