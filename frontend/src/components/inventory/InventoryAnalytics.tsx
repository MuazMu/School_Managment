import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  Wrench,
  Calendar,
  Download
} from 'lucide-react';
import { useBranch } from '@/contexts/BranchContext';

interface InventoryAnalytics {
  asset_utilization: {
    total_assets: number;
    active_assets: number;
    utilization_rate: number;
    trend: 'up' | 'down' | 'stable';
  };
  cost_analysis: {
    total_asset_value: number;
    maintenance_costs: number;
    supply_costs: number;
    monthly_trend: number;
  };
  maintenance_performance: {
    scheduled_maintenance: number;
    completed_on_time: number;
    overdue_maintenance: number;
    compliance_rate: number;
  };
  supply_efficiency: {
    total_supplies: number;
    low_stock_items: number;
    out_of_stock_items: number;
    turnover_rate: number;
  };
  category_breakdown: Record<string, number>;
  monthly_costs: Array<{
    month: string;
    assets: number;
    maintenance: number;
    supplies: number;
  }>;
}

export const InventoryAnalytics: React.FC = () => {
  const [timeRange, setTimeRange] = useState('12_months');
  const { selectedBranch } = useBranch();

  const { data: analytics, isLoading } = useQuery<InventoryAnalytics>({
    queryKey: ['inventory-analytics', selectedBranch, timeRange],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedBranch && selectedBranch !== 'all') {
        params.append('branch_id', selectedBranch);
      }
      params.append('timeRange', timeRange);

      const response = await apiClient.get(`/inventory/analytics?${params}`);
      return response.data || {};
    },
    enabled: !!selectedBranch,
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down': return <TrendingDown className="h-4 w-4 text-red-600" />;
      default: return <div className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading analytics...</div>;
  }

  if (!analytics) {
    return <div className="text-center py-8">No analytics data available</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Inventory Analytics</h2>
          <p className="text-slate-600">Comprehensive insights into inventory performance</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border rounded-md"
          >
            <option value="3_months">Last 3 Months</option>
            <option value="6_months">Last 6 Months</option>
            <option value="12_months">Last 12 Months</option>
            <option value="24_months">Last 24 Months</option>
          </select>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Asset Utilization</p>
                <div className="flex items-center space-x-2">
                  <div className="text-2xl font-bold text-blue-600">
                    {analytics.asset_utilization?.utilization_rate || 0}%
                  </div>
                  {getTrendIcon(analytics.asset_utilization?.trend || 'stable')}
                </div>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Asset Value</p>
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(analytics.cost_analysis?.total_asset_value || 0)}
                </div>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Maintenance Compliance</p>
                <div className="text-2xl font-bold text-orange-600">
                  {analytics.maintenance_performance?.compliance_rate || 0}%
                </div>
              </div>
              <Wrench className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Supply Turnover</p>
                <div className="text-2xl font-bold text-purple-600">
                  {analytics.supply_efficiency?.turnover_rate || 0}x
                </div>
              </div>
              <BarChart3 className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Asset Utilization */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Package className="h-5 w-5" />
              <span>Asset Utilization</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Total Assets</span>
              <span className="font-medium">{analytics.asset_utilization?.total_assets || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Active Assets</span>
              <span className="font-medium">{analytics.asset_utilization?.active_assets || 0}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{ width: `${analytics.asset_utilization?.utilization_rate || 0}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>

        {/* Maintenance Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Wrench className="h-5 w-5" />
              <span>Maintenance Performance</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Scheduled</span>
              <span className="font-medium">{analytics.maintenance_performance?.scheduled_maintenance || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Completed On Time</span>
              <span className="font-medium">{analytics.maintenance_performance?.completed_on_time || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Overdue</span>
              <span className="font-medium text-red-600">{analytics.maintenance_performance?.overdue_maintenance || 0}</span>
            </div>
          </CardContent>
        </Card>

        {/* Cost Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <DollarSign className="h-5 w-5" />
              <span>Cost Analysis</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Asset Value</span>
              <span className="font-medium">{formatCurrency(analytics.cost_analysis?.total_asset_value || 0)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Maintenance Costs</span>
              <span className="font-medium">{formatCurrency(analytics.cost_analysis?.maintenance_costs || 0)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Supply Costs</span>
              <span className="font-medium">{formatCurrency(analytics.cost_analysis?.supply_costs || 0)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Supply Efficiency */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Supply Efficiency</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Total Supplies</span>
              <span className="font-medium">{analytics.supply_efficiency?.total_supplies || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Low Stock Items</span>
              <span className="font-medium text-yellow-600">{analytics.supply_efficiency?.low_stock_items || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Out of Stock</span>
              <span className="font-medium text-red-600">{analytics.supply_efficiency?.out_of_stock_items || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      {analytics.category_breakdown && Object.keys(analytics.category_breakdown).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Asset Category Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
              {Object.entries(analytics.category_breakdown).map(([category, count]) => (
                <div key={category} className="text-center p-4 bg-slate-50 rounded-lg">
                  <div className="text-2xl font-bold text-slate-900">{count}</div>
                  <div className="text-sm text-slate-600 capitalize">{category}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Monthly Trends */}
      {analytics.monthly_costs && analytics.monthly_costs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Monthly Cost Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-slate-500">
              <Calendar className="h-16 w-16 mx-auto mb-4" />
              <p>Chart visualization would be implemented here</p>
              <p className="text-sm">Showing trends for assets, maintenance, and supplies</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};