import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Link } from 'react-router-dom'
import api from '@/services/api'
import toast from 'react-hot-toast'

export default function Meetings() {
  const [showAddForm, setShowAddForm] = useState(false)
  const [newMeeting, setNewMeeting] = useState({
    shopId: '',
    scheduledDate: '',
    duration: 60,
    type: 'initial',
    notes: '',
  })
  const queryClient = useQueryClient()

  const { data: meetingsData, isLoading } = useQuery('meetings', async () => {
    const response = await api.get('/meetings')
    return response.data
  })

  const { data: shopsData } = useQuery('shops-for-meetings', async () => {
    const response = await api.get('/shops')
    return response.data
  })

  const createMeetingMutation = useMutation(
    (meetingData: any) => api.post('/meetings', meetingData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('meetings')
        toast.success('Meeting scheduled successfully!')
        setShowAddForm(false)
        setNewMeeting({
          shopId: '',
          scheduledDate: '',
          duration: 60,
          type: 'initial',
          notes: '',
        })
      },
    }
  )

  const completeMeetingMutation = useMutation(
    ({ meetingId, data }: { meetingId: string, data: any }) => 
      api.post(`/meetings/${meetingId}/complete`, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('meetings')
        toast.success('Meeting marked as completed!')
      },
    }
  )

  const meetings = meetingsData?.meetings || []
  const shops = shopsData?.shops || []

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    createMeetingMutation.mutate(newMeeting)
  }

  const handleCompleteMeeting = (meetingId: string) => {
    const outcome = prompt('Meeting outcome (interested/demo_requested/not_interested):')
    const notes = prompt('Additional notes:')
    
    if (outcome) {
      completeMeetingMutation.mutate({
        meetingId,
        data: { outcome, notes: notes || '' }
      })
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
        <h1 className="text-2xl font-semibold text-gray-900">Meetings</h1>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn btn-primary"
        >
          Schedule Meeting
        </button>
      </div>

      {showAddForm && (
        <div className="card">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Schedule New Meeting</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="form-label">Shop</label>
              <select
                required
                className="form-input"
                value={newMeeting.shopId}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, shopId: e.target.value }))}
              >
                <option value="">Select a shop</option>
                {shops.map((shop: any) => (
                  <option key={shop._id} value={shop._id}>
                    {shop.name} - {shop.address}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  className="form-input"
                  value={newMeeting.scheduledDate}
                  onChange={(e) => setNewMeeting(prev => ({ ...prev, scheduledDate: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="form-label">Duration (minutes)</label>
                <input
                  type="number"
                  min="15"
                  max="240"
                  className="form-input"
                  value={newMeeting.duration}
                  onChange={(e) => setNewMeeting(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                />
              </div>
            </div>
            
            <div>
              <label className="form-label">Meeting Type</label>
              <select
                className="form-input"
                value={newMeeting.type}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, type: e.target.value }))}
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
                className="form-input"
                rows={3}
                value={newMeeting.notes}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Meeting agenda, preparation notes..."
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={createMeetingMutation.isLoading}
                className="btn btn-primary"
              >
                {createMeetingMutation.isLoading ? 'Scheduling...' : 'Schedule Meeting'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-6">
        {meetings.length > 0 ? (
          meetings.map((meeting: any) => (
            <div key={meeting._id} className="card">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      {meeting.shop?.name || 'Unknown Shop'}
                    </h3>
                    <span className={`status-badge status-${meeting.status}`}>
                      {meeting.status}
                    </span>
                    <span className={`status-badge status-${meeting.type}`}>
                      {meeting.type}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 mb-1">
                    📅 {new Date(meeting.scheduledDate).toLocaleDateString()} at{' '}
                    {new Date(meeting.scheduledDate).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  
                  <p className="text-sm text-gray-500 mb-1">
                    ⏱️ Duration: {meeting.duration} minutes
                  </p>
                  
                  <p className="text-sm text-gray-500">
                    📍 {meeting.shop?.address}
                  </p>
                  
                  {meeting.notes && (
                    <p className="text-sm text-gray-600 mt-2 p-2 bg-gray-50 rounded">
                      📝 {meeting.notes}
                    </p>
                  )}
                  
                  {meeting.outcome && (
                    <p className="text-sm text-green-600 mt-2 p-2 bg-green-50 rounded">
                      ✅ Outcome: {meeting.outcome}
                    </p>
                  )}
                </div>
                
                <div className="flex flex-col space-y-2">
                  <Link
                    to={`/meetings/${meeting._id}`}
                    className="btn btn-secondary text-sm"
                  >
                    View Details
                  </Link>
                  
                  {meeting.status === 'scheduled' && (
                    <button
                      onClick={() => handleCompleteMeeting(meeting._id)}
                      className="btn btn-success text-sm mobile-optimized"
                      disabled={completeMeetingMutation.isLoading}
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
            <p className="text-gray-500 text-lg">No meetings scheduled</p>
            <p className="text-gray-400 mt-2">Schedule your first meeting to get started</p>
          </div>
        )}
      </div>
    </div>
  )
}