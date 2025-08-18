import React, { useState } from 'react'
import { useQuery } from 'react-query'
import { Link } from 'react-router-dom'
import api from '@/services/api'

export default function Shops() {
  const [statusFilter, setStatusFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const { data: shopsData, isLoading } = useQuery(['shops', statusFilter, searchTerm], async () => {
    const params = new URLSearchParams()
    if (statusFilter) params.append('status', statusFilter)
    if (searchTerm) params.append('search', searchTerm)
    
    const response = await api.get(`/shops?${params.toString()}`)
    return response.data
  })

  const shops = shopsData?.shops || []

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
        <h1 className="text-2xl font-semibold text-gray-900">Shops</h1>
        <Link to="/map" className="btn btn-primary">
          Add New Shop
        </Link>
      </div>

      <div className="flex space-x-4 mb-6">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search shops..."
            className="form-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select
          className="form-input w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="prospect">Prospect</option>
          <option value="contacted">Contacted</option>
          <option value="interested">Interested</option>
          <option value="client">Client</option>
          <option value="lost">Lost</option>
        </select>
      </div>

      <div className="grid gap-6">
        {shops.length > 0 ? (
          shops.map((shop: any) => (
            <Link key={shop._id} to={`/shops/${shop._id}`}>
              <div className="card hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{shop.name}</h3>
                      <span className={`status-badge status-${shop.status}`}>
                        {shop.status}
                      </span>
                    </div>
                    <p className="text-gray-600 mb-1">{shop.address}</p>
                    <p className="text-sm text-gray-500">
                      Contact: {shop.contactPerson} • {shop.contactEmail}
                    </p>
                    <p className="text-sm text-gray-500">
                      Business Type: {shop.businessType} • Potential: ${shop.potentialValue.toLocaleString()}
                    </p>
                    {shop.notes && (
                      <p className="text-sm text-gray-600 mt-2 p-2 bg-gray-50 rounded">
                        {shop.notes}
                      </p>
                    )}
                  </div>
                  <div className="text-sm text-gray-500">
                    Added {new Date(shop.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </Link>
          ))
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No shops found</p>
            <p className="text-gray-400 mt-2">
              {searchTerm || statusFilter ? 'Try adjusting your filters' : 'Start by adding shops from the map'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}