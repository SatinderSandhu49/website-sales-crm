import React from 'react'
import { useQuery } from 'react-query'
import api from '@/services/api'

export default function Analytics() {
  const { data: dashboardData } = useQuery('analytics-dashboard', async () => {
    const response = await api.get('/analytics/dashboard')
    return response.data
  })

  const { data: performanceData } = useQuery('sales-performance', async () => {
    const response = await api.get('/analytics/sales-performance')
    return response.data
  })

  const { data: funnelData } = useQuery('conversion-funnel', async () => {
    const response = await api.get('/analytics/conversion-funnel')
    return response.data
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Sales Analytics</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Total Revenue</h3>
          <p className="text-3xl font-bold text-green-600">
            ${dashboardData?.summary?.totalRevenue?.toLocaleString() || '0'}
          </p>
        </div>
        
        <div className="card text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Active Clients</h3>
          <p className="text-3xl font-bold text-blue-600">
            {dashboardData?.summary?.activeShops || 0}
          </p>
        </div>
        
        <div className="card text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Pending Orders</h3>
          <p className="text-3xl font-bold text-yellow-600">
            {dashboardData?.summary?.activeSalesOrders || 0}
          </p>
        </div>
        
        <div className="card text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Open Requests</h3>
          <p className="text-3xl font-bold text-red-600">
            {dashboardData?.summary?.activeRequests || 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Conversion Funnel</h2>
          {funnelData?.funnel ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-gray-100 rounded">
                <span>Prospects</span>
                <span className="font-medium">
                  {funnelData.funnel.prospects.count} ({funnelData.funnel.prospects.percentage.toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-blue-100 rounded">
                <span>Contacted</span>
                <span className="font-medium">
                  {funnelData.funnel.contacted.count} ({funnelData.funnel.contacted.percentage.toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-yellow-100 rounded">
                <span>Interested</span>
                <span className="font-medium">
                  {funnelData.funnel.interested.count} ({funnelData.funnel.interested.percentage.toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-100 rounded">
                <span>Clients</span>
                <span className="font-medium">
                  {funnelData.funnel.clients.count} ({funnelData.funnel.clients.percentage.toFixed(1)}%)
                </span>
              </div>
            </div>
          ) : (
            <p className="text-gray-500">No funnel data available</p>
          )}
        </div>

        <div className="card">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Recent Performance</h2>
          {performanceData?.salesData ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">Last 30 days activity:</p>
              <div className="space-y-2">
                {performanceData.salesData.slice(-7).map((day: any, index: number) => (
                  <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="text-sm">
                      {day._id.month}/{day._id.day}
                    </span>
                    <div className="text-sm">
                      <span className="text-green-600">${day.value.toLocaleString()}</span>
                      <span className="text-gray-500 ml-2">({day.count} orders)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-gray-500">No performance data available</p>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-medium text-gray-900 mb-4">DAO Visualization</h2>
        <div className="bg-gray-100 rounded-lg p-8 text-center">
          <div id="dao-visualization-container" style={{ height: '300px', background: '#f8f9fa', border: '2px dashed #dee2e6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p className="text-gray-500">DAO Visualization will be integrated here</p>
          </div>
          <p className="text-sm text-gray-600 mt-4">
            This space will show interactive 3D visualization of sales network and blockchain transactions
          </p>
        </div>
      </div>
    </div>
  )
}