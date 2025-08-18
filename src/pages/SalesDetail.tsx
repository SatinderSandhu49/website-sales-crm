import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import api from '@/services/api'
import toast from 'react-hot-toast'

export default function SalesDetail() {
  const { id } = useParams()
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery(['sales-order', id], async () => {
    const response = await api.get(`/sales/${id}`)
    return response.data
  })

  const sendOrderMutation = useMutation(
    () => api.post(`/sales/${id}/send`),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['sales-order', id])
        toast.success('Sales order sent to client!')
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

  if (error || !data?.salesOrder) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 text-lg">Sales order not found</p>
        <Link to="/sales" className="btn btn-primary mt-4">
          Back to Sales Orders
        </Link>
      </div>
    )
  }

  const { salesOrder } = data

  const statusColors = {
    draft: 'bg-gray-100 text-gray-800',
    sent: 'bg-blue-100 text-blue-800',
    accepted: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    completed: 'bg-purple-100 text-purple-800'
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <Link to="/sales" className="text-blue-600 hover:text-blue-500 mb-2 inline-block">
            ← Back to Sales Orders
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900">
            Sales Order #{salesOrder._id?.slice(-8)}
          </h1>
          <p className="text-gray-600">for {salesOrder.shop?.name || 'Unknown Shop'}</p>
        </div>
        <div className="flex space-x-2">
          {salesOrder.status === 'draft' && (
            <button
              onClick={() => sendOrderMutation.mutate()}
              disabled={sendOrderMutation.isLoading}
              className="btn btn-primary"
            >
              {sendOrderMutation.isLoading ? 'Sending...' : 'Send to Client'}
            </button>
          )}
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[salesOrder.status] || statusColors.draft}`}>
            {salesOrder.status.charAt(0).toUpperCase() + salesOrder.status.slice(1)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center text-lg font-semibold">
                <span>Total Value:</span>
                <span className="text-green-600">${salesOrder.totalValue?.toLocaleString()}</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Valid Until:</span>
                  <span className="ml-2">{new Date(salesOrder.validUntil).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-gray-600">Created:</span>
                  <span className="ml-2">{new Date(salesOrder.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              
              {salesOrder.notes && (
                <div>
                  <p className="text-sm font-medium text-gray-700">Notes</p>
                  <p className="text-gray-900 p-3 bg-gray-50 rounded">{salesOrder.notes}</p>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Services & Pricing</h2>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Service
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Qty
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {salesOrder.services?.map((service: any, index: number) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{service.name}</div>
                        <div className="text-sm text-gray-500">{service.category}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{service.description}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {service.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${service.price.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ${(service.price * service.quantity).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <td colSpan={4} className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                      Total:
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-lg font-bold text-green-600">
                      ${salesOrder.totalValue?.toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {salesOrder.shop && (
            <div className="card">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Client Information</h2>
              
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-medium text-gray-700">Shop Name</p>
                  <p className="text-gray-900">{salesOrder.shop.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Address</p>
                  <p className="text-gray-900">{salesOrder.shop.address}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Contact Person</p>
                    <p className="text-gray-900">{salesOrder.shop.contactPerson || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Email</p>
                    <p className="text-gray-900">{salesOrder.shop.contactEmail || 'Not provided'}</p>
                  </div>
                </div>
                
                <Link
                  to={`/shops/${salesOrder.shop._id}`}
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
              {salesOrder.status === 'draft' && (
                <button
                  onClick={() => sendOrderMutation.mutate()}
                  disabled={sendOrderMutation.isLoading}
                  className="btn btn-primary w-full"
                >
                  {sendOrderMutation.isLoading ? 'Sending...' : 'Send to Client'}
                </button>
              )}
              <Link
                to={`/meetings?shopId=${salesOrder.shopId}`}
                className="btn btn-secondary w-full"
              >
                Schedule Follow-up
              </Link>
              <button className="btn btn-secondary w-full">
                Download PDF
              </button>
              <button className="btn btn-secondary w-full">
                Send Email
              </button>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Order Status</h2>
            
            <div className="space-y-3">
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-3 ${salesOrder.status === 'draft' ? 'bg-gray-400' : 'bg-green-400'}`}></div>
                <span className="text-sm">Order Created</span>
              </div>
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-3 ${['sent', 'accepted', 'completed'].includes(salesOrder.status) ? 'bg-green-400' : 'bg-gray-300'}`}></div>
                <span className="text-sm">Sent to Client</span>
              </div>
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-3 ${['accepted', 'completed'].includes(salesOrder.status) ? 'bg-green-400' : 'bg-gray-300'}`}></div>
                <span className="text-sm">Client Accepted</span>
              </div>
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-3 ${salesOrder.status === 'completed' ? 'bg-green-400' : 'bg-gray-300'}`}></div>
                <span className="text-sm">Project Completed</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Order Details</h2>
            
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-600">Order ID:</span>
                <span className="ml-2 font-mono">{salesOrder._id}</span>
              </div>
              <div>
                <span className="text-gray-600">Created:</span>
                <span className="ml-2">{new Date(salesOrder.createdAt).toLocaleDateString()}</span>
              </div>
              {salesOrder.updatedAt && (
                <div>
                  <span className="text-gray-600">Updated:</span>
                  <span className="ml-2">{new Date(salesOrder.updatedAt).toLocaleDateString()}</span>
                </div>
              )}
              <div>
                <span className="text-gray-600">Valid Until:</span>
                <span className="ml-2">{new Date(salesOrder.validUntil).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}