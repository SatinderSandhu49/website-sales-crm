import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Link } from 'react-router-dom'
import api from '@/services/api'
import toast from 'react-hot-toast'

export default function Requests() {
  const [statusFilter, setStatusFilter] = useState('')
  const queryClient = useQueryClient()

  const { data: requestsData, isLoading } = useQuery(['requests', statusFilter], async () => {
    const params = new URLSearchParams()
    if (statusFilter) params.append('status', statusFilter)
    
    const response = await api.get(`/requests?${params.toString()}`)
    return response.data
  })

  const closeRequestMutation = useMutation(
    ({ requestId, resolution }: { requestId: string, resolution: string }) => 
      api.post(`/requests/${requestId}/close`, { resolution }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('requests')
        toast.success('Request marked as completed!')
      },
    }
  )

  const requests = requestsData?.requests || []

  const handleCloseRequest = (requestId: string) => {
    const resolution = prompt('How was this request resolved?')
    if (resolution) {
      closeRequestMutation.mutate({ requestId, resolution })
    }
  }

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="card h-24"></div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Client Requests</h1>
        <select
          className="form-input w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in-progress">In Progress</option>
          <option value="waiting">Waiting</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="grid gap-6">
        {requests.length > 0 ? (
          requests.map((request: any) => (
            <div key={request._id} className="card">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      {request.shop?.name || 'Unknown Shop'}
                    </h3>
                    <span className={`status-badge status-${request.status}`}>
                      {request.status}
                    </span>
                    <span className={`status-badge priority-${request.priority}`}>
                      {request.priority} priority
                    </span>
                  </div>
                  
                  <p className="text-gray-600 mb-2">
                    📋 Type: {request.type}
                  </p>
                  
                  <p className="text-gray-700 mb-2">
                    {request.description}
                  </p>
                  
                  {request.dueDate && (
                    <p className="text-sm text-gray-500 mb-1">
                      📅 Due: {new Date(request.dueDate).toLocaleDateString()}
                    </p>
                  )}
                  
                  <p className="text-sm text-gray-500">
                    📅 Created: {new Date(request.createdAt).toLocaleDateString()}
                  </p>
                  
                  {request.notes && (
                    <p className="text-sm text-gray-600 mt-2 p-2 bg-gray-50 rounded">
                      📝 {request.notes}
                    </p>
                  )}
                  
                  {request.resolution && (
                    <p className="text-sm text-green-600 mt-2 p-2 bg-green-50 rounded">
                      ✅ Resolution: {request.resolution}
                    </p>
                  )}
                </div>
                
                <div className="flex flex-col space-y-2">
                  <Link
                    to={`/requests/${request._id}`}
                    className="btn btn-secondary text-sm"
                  >
                    View Details
                  </Link>
                  
                  {request.status !== 'completed' && request.status !== 'cancelled' && (
                    <button
                      onClick={() => handleCloseRequest(request._id)}
                      className="btn btn-success text-sm mobile-optimized"
                      disabled={closeRequestMutation.isLoading}
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No requests found</p>
            <p className="text-gray-400 mt-2">
              {statusFilter ? 'Try adjusting your filter' : 'All client requests will appear here'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}