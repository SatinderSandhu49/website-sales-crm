import React from 'react'
import { useQuery } from 'react-query'
import { Link } from 'react-router-dom'
import api from '@/services/api'

export default function Dashboard() {
  const { data: analytics, loading } = useQuery('dashboard-analytics', async () => {
    const response = await api.get('/analytics/dashboard')
    return response.data
  })

  const { data: upcomingMeetings } = useQuery('upcoming-meetings', async () => {
    const response = await api.get('/meetings?upcoming=true')
    return response.data.meetings.slice(0, 5)
  })

  const { data: activeRequests } = useQuery('active-requests', async () => {
    const response = await api.get('/requests/active')
    return response.data.requests.slice(0, 5)
  })

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-24"></div>
          ))}
        </div>
      </div>
    )
  }

  const stats = [
    {
      name: 'Total Shops',
      value: analytics?.summary?.totalShops || 0,
      icon: '🏪',
      link: '/shops',
    },
    {
      name: 'Active Clients',
      value: analytics?.summary?.activeShops || 0,
      icon: '✅',
      link: '/shops?status=client',
    },
    {
      name: 'Upcoming Meetings',
      value: analytics?.summary?.upcomingMeetings || 0,
      icon: '📅',
      link: '/meetings',
    },
    {
      name: 'Active Sales Orders',
      value: analytics?.summary?.activeSalesOrders || 0,
      icon: '💰',
      link: '/sales',
    },
  ]

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <Link key={stat.name} to={stat.link}>
            <div className="card hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center">
                <div className="text-2xl mr-4">{stat.icon}</div>
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-gray-900">Upcoming Meetings</h2>
            <Link to="/meetings" className="text-blue-600 hover:text-blue-500 text-sm">
              View all
            </Link>
          </div>
          
          {upcomingMeetings && upcomingMeetings.length > 0 ? (
            <div className="space-y-3">
              {upcomingMeetings.map((meeting: any) => (
                <div key={meeting._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{meeting.shop?.name}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(meeting.scheduledDate).toLocaleDateString()} at{' '}
                      {new Date(meeting.scheduledDate).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <span className={`status-badge status-${meeting.type}`}>
                    {meeting.type}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No upcoming meetings</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-gray-900">Active Requests</h2>
            <Link to="/requests" className="text-blue-600 hover:text-blue-500 text-sm">
              View all
            </Link>
          </div>
          
          {activeRequests && activeRequests.length > 0 ? (
            <div className="space-y-3">
              {activeRequests.map((request: any) => (
                <div key={request._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{request.shop?.name}</p>
                    <p className="text-sm text-gray-600">{request.description}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`status-badge priority-${request.priority}`}>
                      {request.priority}
                    </span>
                    <span className={`status-badge status-${request.status}`}>
                      {request.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No active requests</p>
          )}
        </div>
      </div>
    </div>
  )
}