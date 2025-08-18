import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import api from '@/services/api'
import toast from 'react-hot-toast'

export default function MeetingDetail() {
  const { id } = useParams()
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({})
  const [showCompleteForm, setShowCompleteForm] = useState(false)
  const [completeData, setCompleteData] = useState({
    outcome: '',
    notes: '',
    nextActions: ''
  })
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery(['meeting', id], async () => {
    const response = await api.get(`/meetings/${id}`)
    return response.data
  })

  const updateMeetingMutation = useMutation(
    (meetingData: any) => api.put(`/meetings/${id}`, meetingData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['meeting', id])
        toast.success('Meeting updated successfully!')
        setIsEditing(false)
      },
    }
  )

  const completeMeetingMutation = useMutation(
    (completeInfo: any) => api.post(`/meetings/${id}/complete`, completeInfo),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['meeting', id])
        toast.success('Meeting marked as completed!')
        setShowCompleteForm(false)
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

  if (error || !data?.meeting) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 text-lg">Meeting not found</p>
        <Link to="/meetings" className="btn btn-primary mt-4">
          Back to Meetings
        </Link>
      </div>
    )
  }

  const { meeting } = data

  const handleEdit = () => {
    setEditData(meeting)
    setIsEditing(true)
  }

  const handleSave = () => {
    updateMeetingMutation.mutate(editData)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.type === 'datetime-local' ? e.target.value : e.target.value
    setEditData(prev => ({
      ...prev,
      [e.target.name]: value
    }))
  }

  const handleComplete = () => {
    const nextActionsArray = completeData.nextActions 
      ? completeData.nextActions.split('\n').filter(action => action.trim())
      : []
    
    completeMeetingMutation.mutate({
      ...completeData,
      nextActions: nextActionsArray
    })
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toISOString().slice(0, 16)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Link to="/meetings" className="text-blue-600 hover:text-blue-500 mb-2 inline-block">
            ← Back to Meetings
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900">
            Meeting with {meeting.shop?.name || 'Unknown Shop'}
          </h1>
        </div>
        <div className="flex space-x-2">
          {meeting.status === 'scheduled' && (
            <button
              onClick={() => setShowCompleteForm(true)}
              className="btn btn-success mobile-optimized"
            >
              Mark Complete
            </button>
          )}
          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                disabled={updateMeetingMutation.isLoading}
                className="btn btn-success"
              >
                {updateMeetingMutation.isLoading ? 'Saving...' : 'Save'}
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
              Edit Meeting
            </button>
          )}
        </div>
      </div>

      {showCompleteForm && (
        <div className="card bg-green-50 border-green-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Complete Meeting</h2>
          
          <div className="space-y-4">
            <div>
              <label className="form-label">Meeting Outcome</label>
              <select
                className="form-input"
                value={completeData.outcome}
                onChange={(e) => setCompleteData(prev => ({ ...prev, outcome: e.target.value }))}
              >
                <option value="">Select outcome</option>
                <option value="interested">Client Interested</option>
                <option value="demo_requested">Demo Requested</option>
                <option value="quote_requested">Quote Requested</option>
                <option value="not_interested">Not Interested</option>
                <option value="follow_up_needed">Follow-up Needed</option>
                <option value="deal_closed">Deal Closed</option>
              </select>
            </div>
            
            <div>
              <label className="form-label">Meeting Notes</label>
              <textarea
                className="form-input"
                rows={4}
                placeholder="What happened during the meeting?"
                value={completeData.notes}
                onChange={(e) => setCompleteData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
            
            <div>
              <label className="form-label">Next Actions (one per line)</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Send proposal&#10;Schedule follow-up call&#10;Prepare demo"
                value={completeData.nextActions}
                onChange={(e) => setCompleteData(prev => ({ ...prev, nextActions: e.target.value }))}
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={handleComplete}
                disabled={completeMeetingMutation.isLoading}
                className="btn btn-success"
              >
                {completeMeetingMutation.isLoading ? 'Completing...' : 'Complete Meeting'}
              </button>
              <button
                onClick={() => setShowCompleteForm(false)}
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
            <h2 className="text-lg font-medium text-gray-900 mb-4">Meeting Information</h2>
            
            {isEditing ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Date & Time</label>
                    <input
                      type="datetime-local"
                      name="scheduledDate"
                      className="form-input"
                      value={editData.scheduledDate ? formatDateTime(editData.scheduledDate) : ''}
                      onChange={handleChange}
                    />
                  </div>
                  
                  <div>
                    <label className="form-label">Duration (minutes)</label>
                    <input
                      type="number"
                      name="duration"
                      className="form-input"
                      min="15"
                      max="240"
                      value={editData.duration || 60}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                
                <div>
                  <label className="form-label">Meeting Type</label>
                  <select
                    name="type"
                    className="form-input"
                    value={editData.type || ''}
                    onChange={handleChange}
                  >
                    <option value="initial">Initial Meeting</option>
                    <option value="follow-up">Follow-up</option>
                    <option value="demo">Demo</option>
                    <option value="closing">Closing</option>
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
                    <p className="text-sm font-medium text-gray-700">Date & Time</p>
                    <p className="text-gray-900">
                      {new Date(meeting.scheduledDate).toLocaleDateString()} at{' '}
                      {new Date(meeting.scheduledDate).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Duration</p>
                    <p className="text-gray-900">{meeting.duration} minutes</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Type</p>
                    <span className={`status-badge status-${meeting.type}`}>
                      {meeting.type}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Status</p>
                    <span className={`status-badge status-${meeting.status}`}>
                      {meeting.status}
                    </span>
                  </div>
                </div>
                
                {meeting.notes && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Notes</p>
                    <p className="text-gray-900 p-3 bg-gray-50 rounded whitespace-pre-wrap">{meeting.notes}</p>
                  </div>
                )}
                
                {meeting.outcome && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Outcome</p>
                    <p className="text-green-700 p-3 bg-green-50 rounded font-medium">{meeting.outcome}</p>
                  </div>
                )}
                
                {meeting.nextActions && meeting.nextActions.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Next Actions</p>
                    <ul className="list-disc list-inside space-y-1 p-3 bg-blue-50 rounded">
                      {meeting.nextActions.map((action: string, index: number) => (
                        <li key={index} className="text-blue-700">{action}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {meeting.shop && (
            <div className="card">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Shop Information</h2>
              
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-medium text-gray-700">Shop Name</p>
                  <p className="text-gray-900">{meeting.shop.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Address</p>
                  <p className="text-gray-900">{meeting.shop.address}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Contact Person</p>
                    <p className="text-gray-900">{meeting.shop.contactPerson || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Phone</p>
                    <p className="text-gray-900">{meeting.shop.contactPhone || 'Not provided'}</p>
                  </div>
                </div>
                
                <Link
                  to={`/shops/${meeting.shop._id}`}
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
            <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
            
            <div className="space-y-2">
              {meeting.status === 'scheduled' && (
                <button
                  onClick={() => setShowCompleteForm(true)}
                  className="btn btn-success w-full mobile-optimized"
                >
                  Complete Meeting
                </button>
              )}
              <Link
                to={`/sales?shopId=${meeting.shopId}`}
                className="btn btn-primary w-full"
              >
                Create Quote
              </Link>
              <Link
                to={`/meetings?shopId=${meeting.shopId}`}
                className="btn btn-secondary w-full"
              >
                Schedule Follow-up
              </Link>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Meeting Details</h2>
            
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-600">Created:</span>
                <span className="ml-2">{new Date(meeting.createdAt).toLocaleDateString()}</span>
              </div>
              {meeting.updatedAt && (
                <div>
                  <span className="text-gray-600">Updated:</span>
                  <span className="ml-2">{new Date(meeting.updatedAt).toLocaleDateString()}</span>
                </div>
              )}
              <div>
                <span className="text-gray-600">Salesperson:</span>
                <span className="ml-2">{meeting.salespersonId}</span>
              </div>
            </div>
          </div>

          {meeting.status === 'completed' && (
            <div className="card bg-green-50 border-green-200">
              <h2 className="text-lg font-medium text-green-900 mb-2">✅ Meeting Completed</h2>
              <p className="text-sm text-green-700">
                This meeting was successfully completed. All notes and outcomes have been recorded.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}