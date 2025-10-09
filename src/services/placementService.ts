// Comprehensive Placement Service - Full backend integration
import { API_CONFIG } from '@/constants/config';

interface OverviewData {
  metrics: {
    totalApplications: number;
    uniqueCompanies: number;
    offered: number;
    inProgress: number;
    rejected: number;
    onHold: number;
    applied: number;
    conversionRate: string;
    avgResponseTime: string;
  };
  chartData: {
    statusDistribution: Record<string, number>;
    typeDistribution: Record<string, number>;
    conversionFunnel: Record<string, number>;
  };
  recentActivity: Array<{
    id: string;
    studentName: string;
    studentEmail: string;
    company: string;
    status: string;
    type: string;
    timestamp: string;
    role: string;
  }>;
  totalRecords: number;
  dataType: string;
  lastUpdated: string;
}

interface MetricDetail {
  student: string;
  email: string;
  company: string;
  status: string;
  type: string;
  date: string;
  ctc?: string;
  startDate?: string;
  role?: string;
}

class PlacementService {
  private readonly baseUrl: string;
  private readonly timeout: number;
  private activeControllers: Map<string, AbortController> = new Map();

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
    this.timeout = 120000; // 2 minutes - match backend timeout
    console.log(`🔗 PlacementService initialized`);
  }

  private async makeRequest(action: string, params: Record<string, string> = {}, requestId?: string) {
    try {
      // Cancel any existing request with the same ID
      if (requestId && this.activeControllers.has(requestId)) {
        this.activeControllers.get(requestId)?.abort();
        this.activeControllers.delete(requestId);
      }

      const urlParams = new URLSearchParams({ action, ...params });
      const url = `${this.baseUrl}?${urlParams.toString()}`;
      const controller = new AbortController();

      // Store controller for potential cancellation
      if (requestId) {
        this.activeControllers.set(requestId, controller);
      }

      const timeoutId = setTimeout(() => {
        controller.abort();
        if (requestId) {
          this.activeControllers.delete(requestId);
        }
      }, this.timeout);

      console.log(`📡 Making request: ${action}`, params);

      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      // Clean up controller
      if (requestId) {
        this.activeControllers.delete(requestId);
      }

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Request successful: ${action}`, result);
        return result;
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      // Don't log abort errors as errors - they're expected when switching tabs quickly
      if (error instanceof Error && error.name === 'AbortError') {
        console.log(`🚫 Request cancelled: ${action}`, params);
        throw new Error('Request cancelled');
      }
      console.error(`❌ Request failed: ${action}`, error);
      throw error;
    }
  }

  /**
   * Test backend connection
   */
  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const result = await this.makeRequest('test');
      return result;
    } catch (error) {
      return {
        success: false,
        message: (error as Error).message
      };
    }
  }

  /**
   * Get complete overview data for the dashboard
   */
  async getOverviewData(dataType: 'all' | 'internship' | 'full-time' = 'all'): Promise<OverviewData> {
    try {
      const requestId = `overview-${dataType}`;
      const response = await this.makeRequest('getOverviewData', { dataType }, requestId);

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch overview data');
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'Request cancelled') {
        console.log('Overview data request was cancelled - likely due to tab switch');
        throw error;
      }
      console.error('Overview data error:', error);
      throw error;
    }
  }

  /**
   * Get detailed data for a specific metric
   */
  async getMetricDetails(metricId: string, dataType: string = 'all'): Promise<MetricDetail[]> {
    try {
      const response = await this.makeRequest('getMetricDetails', { metricId, dataType });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch metric details');
      }
    } catch (error) {
      console.error('Metric details error:', error);
      throw error;
    }
  }

  /**
   * Get chart data for visualizations
   */
  async getChartData(dataType: string = 'all', chartType: string = 'status') {
    try {
      const response = await this.makeRequest('getChartData', { dataType, chartType });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch chart data');
      }
    } catch (error) {
      console.error('Chart data error:', error);
      throw error;
    }
  }

  /**
   * Get recent activity data
   */
  async getRecentActivity(dataType: string = 'all', limit: number = 20) {
    try {
      const response = await this.makeRequest('getRecentActivity', {
        dataType,
        limit: limit.toString()
      });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch recent activity');
      }
    } catch (error) {
      console.error('Recent activity error:', error);
      throw error;
    }
  }

  /**
   * Get filtered data with various parameters
   */
  async getFilteredData(params: {
    dataType?: string;
    status?: string;
    company?: string;
    limit?: number;
    startDate?: string;
    endDate?: string;
  } = {}) {
    try {
      const queryParams: Record<string, string> = {};

      if (params.dataType) queryParams.dataType = params.dataType;
      if (params.status) queryParams.status = params.status;
      if (params.company) queryParams.company = params.company;
      if (params.limit) queryParams.limit = params.limit.toString();
      if (params.startDate) queryParams.startDate = params.startDate;
      if (params.endDate) queryParams.endDate = params.endDate;

      const response = await this.makeRequest('getFilteredData', queryParams);

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch filtered data');
      }
    } catch (error) {
      console.error('Filtered data error:', error);
      throw error;
    }
  }

  /**
   * Get company breakdown data including zero applications
   */
  async getCompanyBreakdown(dataType: string = 'all') {
    try {
      const response = await this.makeRequest('getCompanyBreakdown', { dataType });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch company breakdown data');
      }
    } catch (error) {
      console.error('Company breakdown error:', error);
      throw error;
    }
  }

  /**
   * Get applications awaiting next steps
   */
  async getNextStepsAwaited(dataType: string = 'all') {
    try {
      const response = await this.makeRequest('getNextStepsAwaited', { dataType });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch next steps awaited data');
      }
    } catch (error) {
      console.error('Next steps awaited error:', error);
      throw error;
    }
  }

  /**
   * Get CTC analysis data
   */
  async getCTCAnalysis(dataType: string = 'all') {
    try {
      const response = await this.makeRequest('getCTCAnalysis', { dataType });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch CTC analysis data');
      }
    } catch (error) {
      console.error('CTC analysis error:', error);
      throw error;
    }
  }

  /**
   * Get student status distribution data
   */
  async getStudentStatusDistribution(dataType: string = 'all') {
    try {
      const response = await this.makeRequest('getStudentStatusDistribution', { dataType });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to fetch student status distribution data');
      }
    } catch (error) {
      console.error('Student status distribution error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const placementService = new PlacementService();
export default placementService;