import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import api from '@/services/api'
import toast from 'react-hot-toast'

export default function RequestDetail() {
  const { id } = useParams()
  const [showCloseForm, setShowCloseForm] = useState(false)
  const [resolution, setResolution] = useState('')
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery(['request', id], async () => {
    const response = await api.get(`/requests/${id}`)
    return response.data
  })

  const closeRequestMutation = useMutation(
    (resolutionData: any) => api.post(`/requests/${id}/close`, resolutionData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['request', id])
        toast.success('Request marked as completed!')
        setShowCloseForm(false)
      },
    }
  )

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        <div className="card h-64"></div>
      </div>
    )
  }

  if (error || !data?.request) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 text-lg">Request not found</p>
        <Link to="/requests" className="btn btn-primary mt-4">
          Back to Requests
        </Link>
      </div>
    )
  }

  const { request } = data

  const priorityColors = {
    low: 'bg-gray-100 text-gray-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-orange-100 text-orange-800',
    urgent: 'bg-red-100 text-red-800'
  }

  const statusColors = {
    open: 'bg-blue-100 text-blue-800',
    'in-progress': 'bg-yellow-100 text-yellow-800',
    waiting: 'bg-purple-100 text-purple-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800'
  }

  const handleClose = () => {
    closeRequestMutation.mutate({ resolution })
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Link to="/requests" className="text-blue-600 hover:text-blue-500 mb-2 inline-block">
            ← Back to Requests
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900">
            Request #{request._id?.slice(-8)}
          </h1>
          <p className="text-gray-600">from {request.shop?.name || 'Unknown Shop'}</p>
        </div>
        <div className="flex space-x-2 items-center">
          {request.status !== 'completed' && request.status !== 'cancelled' && (
            <button
              onClick={() => setShowCloseForm(true)}
              className="btn btn-success mobile-optimized"
            >
              Mark Complete
            </button>
          )}
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[request.status] || statusColors.open}`}>
            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
          </span>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${priorityColors[request.priority] || priorityColors.medium}`}>
            {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)} Priority
          </span>
        </div>
      </div>

      {showCloseForm && (
        <div className="card bg-green-50 border-green-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Close Request</h2>
          
          <div className="space-y-4">
            <div>
              <label className="form-label">Resolution</label>
              <textarea
                className="form-input"
                rows={4}
                placeholder="How was this request resolved?"
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={handleClose}
                disabled={closeRequestMutation.isLoading}
                className="btn btn-success"
              >
                {closeRequestMutation.isLoading ? 'Closing...' : 'Close Request'}
              </button>
              <button
                onClick={() => setShowCloseForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Request Details</h2>
            
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-700">Type</p>
                <p className="text-gray-900 capitalize">{request.type}</p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-700">Description</p>
                <p className="text-gray-900 p-3 bg-gray-50 rounded whitespace-pre-wrap">{request.description}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">Priority</p>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${priorityColors[request.priority] || priorityColors.medium}`}>
                    {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Status</p>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[request.status] || statusColors.open}`}>
                    {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">Created</p>
                  <p className="text-gray-900">{new Date(request.createdAt).toLocaleDateString()}</p>
                </div>
                {request.dueDate && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Due Date</p>
                    <p className="text-gray-900">{new Date(request.dueDate).toLocaleDateString()}</p>
                  </div>
                )}
              </div>
              
              {request.notes && (
                <div>
                  <p className="text-sm font-medium text-gray-700">Notes</p>
                  <p className="text-gray-900 p-3 bg-gray-50 rounded whitespace-pre-wrap">{request.notes}</p>
                </div>
              )}
              
              {request.resolution && (
                <div>
                  <p className="text-sm font-medium text-gray-700">Resolution</p>
                  <p className="text-green-700 p-3 bg-green-50 rounded font-medium whitespace-pre-wrap">{request.resolution}</p>
                </div>
              )}
            </div>
          </div>

          {request.shop && (
            <div className="card">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Shop Information</h2>
              
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-medium text-gray-700">Shop Name</p>
                  <p className="text-gray-900">{request.shop.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Address</p>
                  <p className="text-gray-900">{request.shop.address}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Contact Person</p>
                    <p className="text-gray-900">{request.shop.contactPerson || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Phone</p>
                    <p className="text-gray-900">{request.shop.contactPhone || 'Not provided'}</p>
                  </div>
                </div>
                
                <Link
                  to={`/shops/${request.shop._id}`}
                  className="btn btn-secondary mt-4 inline-block"
                >
                  View Shop Details →
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Actions</h2>
            
            <div className="space-y-2">
              {request.status !== 'completed' && request.status !== 'cancelled' && (
                <button
                  onClick={() => setShowCloseForm(true)}
                  className="btn btn-success w-full mobile-optimized"
                >
                  Mark Complete
                </button>
              )}
              <Link
                to={`/meetings?shopId=${request.shopId}`}
                className="btn btn-secondary w-full"
              >
                Schedule Meeting
              </Link>
              <Link
                to={`/sales?shopId=${request.shopId}`}
                className="btn btn-secondary w-full"
              >
                Create Quote
              </Link>
              <button className="btn btn-secondary w-full">
                Send Email
              </button>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Request Timeline</h2>
            
            <div className="space-y-3">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-blue-400 rounded-full mr-3"></div>
                <div>
                  <span className="text-sm font-medium">Request Created</span>
                  <p className="text-xs text-gray-500">{new Date(request.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              
              {request.status === 'in-progress' && (
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-yellow-400 rounded-full mr-3"></div>
                  <div>
                    <span className="text-sm font-medium">In Progress</span>
                    <p className="text-xs text-gray-500">Work started</p>
                  </div>
                </div>
              )}
              
              {request.status === 'completed' && (
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-400 rounded-full mr-3"></div>
                  <div>
                    <span className="text-sm font-medium">Completed</span>
                    <p className="text-xs text-gray-500">
                      {request.completedAt ? new Date(request.completedAt).toLocaleDateString() : 'Recently'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Request Info</h2>
            
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-600">Request ID:</span>
                <span className="ml-2 font-mono">{request._id}</span>
              </div>
              <div>
                <span className="text-gray-600">Type:</span>
                <span className="ml-2 capitalize">{request.type}</span>
              </div>
              <div>
                <span className="text-gray-600">Created:</span>
                <span className="ml-2">{new Date(request.createdAt).toLocaleDateString()}</span>
              </div>
              {request.updatedAt && (
                <div>
                  <span className="text-gray-600">Updated:</span>
                  <span className="ml-2">{new Date(request.updatedAt).toLocaleDateString()}</span>
                </div>
              )}
              {request.dueDate && (
                <div>
                  <span className="text-gray-600">Due:</span>
                  <span className="ml-2">{new Date(request.dueDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>

          {request.status === 'completed' && (
            <div className="card bg-green-50 border-green-200">
              <h2 className="text-lg font-medium text-green-900 mb-2">✅ Request Completed</h2>
              <p className="text-sm text-green-700">
                This request has been successfully resolved.
              </p>
              {request.completedAt && (
                <p className="text-xs text-green-600 mt-1">
                  Completed on {new Date(request.completedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}