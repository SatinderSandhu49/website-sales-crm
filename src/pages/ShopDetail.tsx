import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import api from '@/services/api'
import toast from 'react-hot-toast'

export default function ShopDetail() {
  const { id } = useParams()
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({})
  const [showRequestForm, setShowRequestForm] = useState(false)
  const [requestData, setRequestData] = useState({
    type: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    notes: ''
  })
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery(['shop', id], async () => {
    const response = await api.get(`/shops/${id}`)
    return response.data
  })

  const updateShopMutation = useMutation(
    (shopData: any) => api.put(`/shops/${id}`, shopData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['shop', id])
        toast.success('Shop updated successfully!')
        setIsEditing(false)
      },
    }
  )

  const createRequestMutation = useMutation(
    (requestInfo: any) => api.post('/requests', { ...requestInfo, shopId: id }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['shop', id])
        toast.success('Request created successfully!')
        setShowRequestForm(false)
        setRequestData({
          type: '',
          description: '',
          priority: 'medium',
          dueDate: '',
          notes: ''
        })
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

  if (error || !data?.shop) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 text-lg">Shop not found</p>
        <Link to="/shops" className="btn btn-primary mt-4">
          Back to Shops
        </Link>
      </div>
    )
  }

  const { shop, meetings = [], salesOrders = [] } = data

  const handleEdit = () => {
    setEditData(shop)
    setIsEditing(true)
  }

  const handleSave = () => {
    updateShopMutation.mutate(editData)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setEditData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleRequestChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setRequestData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleCreateRequest = () => {
    if (!requestData.type || !requestData.description) {
      toast.error('Type and description are required')
      return
    }
    createRequestMutation.mutate(requestData)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Link to="/shops" className="text-blue-600 hover:text-blue-500 mb-2 inline-block">
            ← Back to Shops
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900">{shop.name}</h1>
        </div>
        <div className="flex space-x-2">
          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                disabled={updateShopMutation.isLoading}
                className="btn btn-success"
              >
                {updateShopMutation.isLoading ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </>
          ) : (
            <button onClick={handleEdit} className="btn btn-primary">
              Edit Shop
            </button>
          )}
        </div>
      </div>

      {showRequestForm && (
        <div className="card bg-blue-50 border-blue-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Create New Request</h2>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Request Type</label>
                <select
                  name="type"
                  className="form-input"
                  value={requestData.type}
                  onChange={handleRequestChange}
                >
                  <option value="">Select type</option>
                  <option value="support">Support Issue</option>
                  <option value="feature">Feature Request</option>
                  <option value="bug">Bug Report</option>
                  <option value="consultation">Consultation</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="training">Training</option>
                  <option value="other">Other</option>
                </select>
              </div>
              
              <div>
                <label className="form-label">Priority</label>
                <select
                  name="priority"
                  className="form-input"
                  value={requestData.priority}
                  onChange={handleRequestChange}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            
            <div>
              <label className="form-label">Description</label>
              <textarea
                name="description"
                className="form-input"
                rows={4}
                placeholder="Describe the request in detail..."
                value={requestData.description}
                onChange={handleRequestChange}
              />
            </div>
            
            <div>
              <label className="form-label">Due Date (optional)</label>
              <input
                type="date"
                name="dueDate"
                className="form-input"
                value={requestData.dueDate}
                onChange={handleRequestChange}
              />
            </div>
            
            <div>
              <label className="form-label">Additional Notes</label>
              <textarea
                name="notes"
                className="form-input"
                rows={3}
                placeholder="Any additional information..."
                value={requestData.notes}
                onChange={handleRequestChange}
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={handleCreateRequest}
                disabled={createRequestMutation.isLoading}
                className="btn btn-success"
              >
                {createRequestMutation.isLoading ? 'Creating...' : 'Create Request'}
              </button>
              <button
                onClick={() => setShowRequestForm(false)}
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
            <h2 className="text-lg font-medium text-gray-900 mb-4">Shop Information</h2>
            
            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <label className="form-label">Shop Name</label>
                  <input
                    type="text"
                    name="name"
                    className="form-input"
                    value={editData.name || ''}
                    onChange={handleChange}
                  />
                </div>
                
                <div>
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    name="address"
                    className="form-input"
                    value={editData.address || ''}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Contact Person</label>
                    <input
                      type="text"
                      name="contactPerson"
                      className="form-input"
                      value={editData.contactPerson || ''}
                      onChange={handleChange}
                    />
                  </div>
                  
                  <div>
                    <label className="form-label">Contact Email</label>
                    <input
                      type="email"
                      name="contactEmail"
                      className="form-input"
                      value={editData.contactEmail || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="form-label">Contact Phone</label>
                    <input
                      type="tel"
                      name="contactPhone"
                      className="form-input"
                      value={editData.contactPhone || ''}
                      onChange={handleChange}
                    />
                  </div>
                  
                  <div>
                    <label className="form-label">Business Type</label>
                    <select
                      name="businessType"
                      className="form-input"
                      value={editData.businessType || ''}
                      onChange={handleChange}
                    >
                      <option value="">Select type</option>
                      <option value="restaurant">Restaurant</option>
                      <option value="retail">Retail</option>
                      <option value="service">Service</option>
                      <option value="healthcare">Healthcare</option>
                      <option value="professional">Professional</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="form-label">Potential Value ($)</label>
                    <input
                      type="number"
                      name="potentialValue"
                      className="form-input"
                      value={editData.potentialValue || 0}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                
                <div>
                  <label className="form-label">Status</label>
                  <select
                    name="status"
                    className="form-input"
                    value={editData.status || ''}
                    onChange={handleChange}
                  >
                    <option value="prospect">Prospect</option>
                    <option value="contacted">Contacted</option>
                    <option value="interested">Interested</option>
                    <option value="client">Client</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
                
                <div>
                  <label className="form-label">Notes</label>
                  <textarea
                    name="notes"
                    className="form-input"
                    rows={4}
                    value={editData.notes || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Address</p>
                    <p className="text-gray-900">{shop.address}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Status</p>
                    <span className={`status-badge status-${shop.status}`}>
                      {shop.status}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Contact Person</p>
                    <p className="text-gray-900">{shop.contactPerson || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Email</p>
                    <p className="text-gray-900">{shop.contactEmail || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Phone</p>
                    <p className="text-gray-900">{shop.contactPhone || 'Not provided'}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Business Type</p>
                    <p className="text-gray-900">{shop.businessType || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Potential Value</p>
                    <p className="text-gray-900">${shop.potentialValue?.toLocaleString() || '0'}</p>
                  </div>
                </div>
                
                {shop.notes && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Notes</p>
                    <p className="text-gray-900 p-3 bg-gray-50 rounded">{shop.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-900">Recent Meetings</h2>
              <Link
                to={`/meetings?shopId=${shop._id}`}
                className="btn btn-primary"
              >
                Schedule Meeting
              </Link>
            </div>
            
            {meetings.length > 0 ? (
              <div className="space-y-3">
                {meetings.slice(0, 5).map((meeting: any) => (
                  <div key={meeting._id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">
                          {new Date(meeting.scheduledDate).toLocaleDateString()} - {meeting.type}
                        </p>
                        <p className="text-sm text-gray-600">
                          Status: <span className={`status-badge status-${meeting.status}`}>
                            {meeting.status}
                          </span>
                        </p>
                        {meeting.notes && (
                          <p className="text-sm text-gray-600 mt-1">{meeting.notes}</p>
                        )}
                      </div>
                      <Link
                        to={`/meetings/${meeting._id}`}
                        className="text-blue-600 hover:text-blue-500 text-sm"
                      >
                        View →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No meetings scheduled</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-900">Quick Actions</h2>
            </div>
            
            <div className="space-y-2">
              <Link
                to={`/meetings?shopId=${shop._id}`}
                className="btn btn-primary w-full"
              >
                Schedule Meeting
              </Link>
              <Link
                to={`/sales?shopId=${shop._id}`}
                className="btn btn-secondary w-full"
              >
                Create Quote
              </Link>
              <button 
                onClick={() => setShowRequestForm(true)}
                className="btn btn-secondary w-full"
              >
                Add Request
              </button>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Sales Orders</h2>
            
            {salesOrders.length > 0 ? (
              <div className="space-y-2">
                {salesOrders.map((order: any) => (
                  <div key={order._id} className="p-2 bg-gray-50 rounded">
                    <p className="text-sm font-medium">${order.totalValue?.toLocaleString()}</p>
                    <p className="text-xs text-gray-600">
                      Status: <span className={`status-badge status-${order.status}`}>
                        {order.status}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No sales orders yet</p>
            )}
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Shop Details</h2>
            
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-600">Created:</span>
                <span className="ml-2">{new Date(shop.createdAt).toLocaleDateString()}</span>
              </div>
              {shop.updatedAt && (
                <div>
                  <span className="text-gray-600">Updated:</span>
                  <span className="ml-2">{new Date(shop.updatedAt).toLocaleDateString()}</span>
                </div>
              )}
              <div>
                <span className="text-gray-600">Location:</span>
                <span className="ml-2">
                  {shop.coordinates?.lat?.toFixed(4)}, {shop.coordinates?.lng?.toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}