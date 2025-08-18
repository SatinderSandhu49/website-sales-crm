import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Link } from 'react-router-dom'
import api from '@/services/api'
import toast from 'react-hot-toast'

export default function Sales() {
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    shopId: '',
    services: [],
    validUntil: '',
    notes: ''
  })
  const [selectedServices, setSelectedServices] = useState([])
  const queryClient = useQueryClient()

  const { data: salesResponse, isLoading } = useQuery('sales-orders', async () => {
    const response = await api.get('/sales')
    return response.data
  })

  const { data: servicesData } = useQuery('services', async () => {
    const response = await api.get('/sales/services')
    return response.data
  })

  const { data: shopsData } = useQuery('shops-for-sales', async () => {
    const response = await api.get('/shops')
    return response.data
  })

  const sendOrderMutation = useMutation(
    (orderId: string) => api.post(`/sales/${orderId}/send`),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('sales-orders')
        toast.success('Sales order sent to client!')
      },
    }
  )

  const createOrderMutation = useMutation(
    (orderData: any) => api.post('/sales', orderData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('sales-orders')
        toast.success('Sales order created successfully!')
        setShowAddForm(false)
        setFormData({
          shopId: '',
          services: [],
          validUntil: '',
          notes: ''
        })
        setSelectedServices([])
      },
    }
  )

  const salesOrders = salesResponse?.salesOrders || []
  const services = servicesData?.services || []
  const shops = shopsData?.shops || []

  const handleFormDataChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const addService = (service: any) => {
    const newService = { ...service, quantity: 1 }
    setSelectedServices(prev => [...prev, newService])
  }

  const removeService = (index: number) => {
    setSelectedServices(prev => prev.filter((_, i) => i !== index))
  }

  const updateServiceQuantity = (index: number, quantity: number) => {
    setSelectedServices(prev => 
      prev.map((service, i) => i === index ? { ...service, quantity } : service)
    )
  }

  const handleCreateOrder = () => {
    if (!formData.shopId || selectedServices.length === 0) {
      toast.error('Please select a shop and at least one service')
      return
    }

    const orderData = {
      ...formData,
      services: selectedServices,
      validUntil: formData.validUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    }

    createOrderMutation.mutate(orderData)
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
        <h1 className="text-2xl font-semibold text-gray-900">Sales Orders</h1>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn btn-primary"
        >
          Create Order
        </button>
      </div>

      {showAddForm && (
        <div className="card bg-green-50 border-green-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Create Sales Order</h2>
          
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Select Shop</label>
                <select
                  name="shopId"
                  className="form-input"
                  value={formData.shopId}
                  onChange={handleFormDataChange}
                >
                  <option value="">Choose a shop</option>
                  {shops.map((shop: any) => (
                    <option key={shop._id} value={shop._id}>
                      {shop.name} - {shop.address}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="form-label">Valid Until</label>
                <input
                  type="date"
                  name="validUntil"
                  className="form-input"
                  value={formData.validUntil}
                  onChange={handleFormDataChange}
                />
              </div>
            </div>

            <div>
              <label className="form-label">Available Services</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {services.map((service: any) => (
                  <div key={service.id} className="p-3 bg-white border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{service.name}</h4>
                        <p className="text-sm text-gray-600">{service.description}</p>
                        <p className="text-sm font-medium text-green-600">${service.price.toLocaleString()}</p>
                        <p className="text-xs text-gray-500 capitalize">{service.category}</p>
                      </div>
                      <button
                        onClick={() => addService(service)}
                        className="btn btn-primary text-sm"
                        disabled={selectedServices.some(s => s.id === service.id)}
                      >
                        {selectedServices.some(s => s.id === service.id) ? 'Added' : 'Add'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selectedServices.length > 0 && (
              <div>
                <label className="form-label">Selected Services</label>
                <div className="space-y-2">
                  {selectedServices.map((service: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div className="flex-1">
                        <span className="font-medium">{service.name}</span>
                        <span className="text-gray-600 ml-2">${service.price.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          min="1"
                          value={service.quantity}
                          onChange={(e) => updateServiceQuantity(index, parseInt(e.target.value) || 1)}
                          className="form-input w-16 text-center"
                        />
                        <span className="text-sm font-medium">
                          = ${(service.price * service.quantity).toLocaleString()}
                        </span>
                        <button
                          onClick={() => removeService(index)}
                          className="text-red-600 hover:text-red-500"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="text-right">
                    <span className="text-lg font-bold">
                      Total: ${selectedServices.reduce((sum, service) => sum + (service.price * service.quantity), 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="form-label">Notes (optional)</label>
              <textarea
                name="notes"
                className="form-input"
                rows={3}
                placeholder="Additional notes for this order..."
                value={formData.notes}
                onChange={handleFormDataChange}
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={handleCreateOrder}
                disabled={createOrderMutation.isLoading}
                className="btn btn-success"
              >
                {createOrderMutation.isLoading ? 'Creating...' : 'Create Order'}
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6">
        {salesOrders.length > 0 ? (
          salesOrders.map((order: any) => (
            <div key={order._id} className="card">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      {order.shop?.name || 'Unknown Shop'}
                    </h3>
                    <span className={`status-badge status-${order.status}`}>
                      {order.status}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 mb-2">
                    💰 Total Value: ${order.totalValue.toLocaleString()}
                  </p>
                  
                  <div className="mb-2">
                    <p className="text-sm font-medium text-gray-700 mb-1">Services:</p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {order.services.map((service: any, index: number) => (
                        <li key={index}>
                          • {service.name} - ${service.price} x {service.quantity}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <p className="text-sm text-gray-500">
                    📅 Created: {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                  
                  <p className="text-sm text-gray-500">
                    ⏰ Valid Until: {new Date(order.validUntil).toLocaleDateString()}
                  </p>
                  
                  {order.notes && (
                    <p className="text-sm text-gray-600 mt-2 p-2 bg-gray-50 rounded">
                      📝 {order.notes}
                    </p>
                  )}
                </div>
                
                <div className="flex flex-col space-y-2">
                  <Link
                    to={`/sales/${order._id}`}
                    className="btn btn-secondary text-sm"
                  >
                    View Details
                  </Link>
                  
                  {order.status === 'draft' && (
                    <button
                      onClick={() => sendOrderMutation.mutate(order._id)}
                      className="btn btn-primary text-sm"
                      disabled={sendOrderMutation.isLoading}
                    >
                      Send to Client
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No sales orders yet</p>
            <p className="text-gray-400 mt-2">Create your first sales order to get started</p>
          </div>
        )}
      </div>
    </div>
  )
}