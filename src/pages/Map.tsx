import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import api from '@/services/api'
import toast from 'react-hot-toast'
import 'leaflet/dist/leaflet.css'

delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

const customIcons = {
  prospect: new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  }),
  contacted: new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  }),
  interested: new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  }),
  client: new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  }),
  lost: new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  }),
}

function AddShopMarker({ onAddShop }: { onAddShop: (lat: number, lng: number) => void }) {
  const [position, setPosition] = useState<L.LatLng | null>(null)

  useMapEvents({
    click(e) {
      setPosition(e.latlng)
      onAddShop(e.latlng.lat, e.latlng.lng)
    },
  })

  return position === null ? null : (
    <Marker position={position}>
      <Popup>Click here to add a new shop</Popup>
    </Marker>
  )
}

export default function Map() {
  const [center, setCenter] = useState<[number, number]>([40.7128, -74.0060]) // NYC default
  const [addingShop, setAddingShop] = useState(false)
  const [newShopData, setNewShopData] = useState({
    name: '',
    address: '',
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    businessType: '',
    potentialValue: 0,
    notes: '',
    coordinates: { lat: 0, lng: 0 },
  })
  const queryClient = useQueryClient()

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCenter([position.coords.latitude, position.coords.longitude])
        },
        () => {
          console.log('Could not get location')
        }
      )
    }
  }, [])

  const { data: shops } = useQuery('shops', async () => {
    const response = await api.get('/shops')
    return response.data.shops
  })

  const createShopMutation = useMutation(
    (shopData: any) => api.post('/shops', shopData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('shops')
        toast.success('Shop added successfully!')
        setAddingShop(false)
        setNewShopData({
          name: '',
          address: '',
          contactPerson: '',
          contactEmail: '',
          contactPhone: '',
          businessType: '',
          potentialValue: 0,
          notes: '',
          coordinates: { lat: 0, lng: 0 },
        })
      },
    }
  )

  const handleAddShop = (lat: number, lng: number) => {
    setNewShopData(prev => ({
      ...prev,
      coordinates: { lat, lng }
    }))
    setAddingShop(true)
  }

  const handleSubmitShop = async (e: React.FormEvent) => {
    e.preventDefault()
    createShopMutation.mutate(newShopData)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Sales Territory Map</h1>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 text-sm">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span>Prospect</span>
            <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
            <span>Contacted</span>
            <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
            <span>Interested</span>
            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
            <span>Client</span>
            <div className="w-3 h-3 bg-red-400 rounded-full"></div>
            <span>Lost</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card p-0 overflow-hidden" style={{ height: '600px' }}>
            <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {shops?.map((shop: any) => (
                <Marker
                  key={shop._id}
                  position={[shop.coordinates.lat, shop.coordinates.lng]}
                  icon={customIcons[shop.status as keyof typeof customIcons]}
                >
                  <Popup>
                    <div className="p-2">
                      <h3 className="font-semibold text-lg">{shop.name}</h3>
                      <p className="text-sm text-gray-600">{shop.address}</p>
                      <p className="text-sm">Contact: {shop.contactPerson}</p>
                      <p className="text-sm">Status: 
                        <span className={`ml-1 px-2 py-1 rounded text-xs bg-${shop.status === 'client' ? 'green' : shop.status === 'interested' ? 'yellow' : 'gray'}-100`}>
                          {shop.status}
                        </span>
                      </p>
                      <p className="text-sm">Potential: ${shop.potentialValue}</p>
                      {shop.notes && (
                        <p className="text-sm mt-2 p-2 bg-gray-50 rounded">{shop.notes}</p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
              
              <AddShopMarker onAddShop={handleAddShop} />
            </MapContainer>
          </div>
          <p className="text-sm text-gray-600 mt-2">
            Click anywhere on the map to add a new shop
          </p>
        </div>

        <div className="card">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Add New Shop</h2>
          
          {addingShop ? (
            <form onSubmit={handleSubmitShop} className="space-y-4">
              <div>
                <label className="form-label">Shop Name</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newShopData.name}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="form-label">Address</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newShopData.address}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="form-label">Contact Person</label>
                <input
                  type="text"
                  className="form-input"
                  value={newShopData.contactPerson}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, contactPerson: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="form-label">Contact Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={newShopData.contactEmail}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, contactEmail: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="form-label">Contact Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={newShopData.contactPhone}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, contactPhone: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="form-label">Business Type</label>
                <select
                  className="form-input"
                  value={newShopData.businessType}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, businessType: e.target.value }))}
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
                  min="0"
                  className="form-input"
                  value={newShopData.potentialValue}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, potentialValue: parseInt(e.target.value) || 0 }))}
                />
              </div>
              
              <div>
                <label className="form-label">Notes</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={newShopData.notes}
                  onChange={(e) => setNewShopData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  type="submit"
                  disabled={createShopMutation.isLoading}
                  className="btn btn-primary flex-1"
                >
                  {createShopMutation.isLoading ? 'Adding...' : 'Add Shop'}
                </button>
                <button
                  type="button"
                  onClick={() => setAddingShop(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">Click on the map to add a new shop</p>
              <div className="text-sm text-gray-400">
                Coordinates: {newShopData.coordinates.lat.toFixed(6)}, {newShopData.coordinates.lng.toFixed(6)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}