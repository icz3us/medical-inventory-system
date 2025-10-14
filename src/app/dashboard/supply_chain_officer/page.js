'use client'

import { useState, useEffect } from 'react'
import ClientOnly from '@/components/ClientOnly'

// Force dynamic rendering to prevent prerendering issues
export const dynamic = 'force-dynamic'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { inventoryService, requestService } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Plus, 
  Edit, 
  Package, 
  TrendingUp,
  AlertTriangle,
  ShoppingCart,
  CheckCircle,
  Clock,
  ArrowLeft,
  Search
} from 'lucide-react'
import Link from 'next/link'

export default function SupplyChainOfficerDashboard() {
  const [items, setItems] = useState([])
  const [requests, setRequests] = useState([])
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false)
  const [requestToApprove, setRequestToApprove] = useState(null)
  const [isAddConfirmDialogOpen, setIsAddConfirmDialogOpen] = useState(false)
  const [itemSearchTerm, setItemSearchTerm] = useState('')
  const [requestSearchTerm, setRequestSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isMounted, setIsMounted] = useState(false)
  const [itemSortBy, setItemSortBy] = useState('name')
  const [itemSortOrder, setItemSortOrder] = useState('asc')
  const [requestSortBy, setRequestSortBy] = useState('request_date')
  const [requestSortOrder, setRequestSortOrder] = useState('desc')
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    quantity: '',
    category: '',
    unit: '',
    expiry_date: '',
    supplier: '',
    cost_per_unit: '',
    min_threshold: ''
  })

  const loadData = async () => {
    setIsLoading(true)
    try {
    await Promise.all([loadItems(), loadRequests()])
    } finally {
      setIsLoading(false)
    }
  }

  const loadItems = async () => {
    try {
    const { data, error } = await inventoryService.getItems()
    if (error) {
      console.error('Error loading items:', error)
      setItems([])
    } else {
        console.log('Loaded items:', data)
      setItems(data || [])
      }
    } catch (error) {
      console.error('Error in loadItems:', error)
      setItems([])
    }
  }

  const loadRequests = async () => {
    try {
    const { data, error } = await requestService.getRequests()
    if (error) {
      console.error('Error loading requests:', error)
      setRequests([])
    } else {
        console.log('Loaded requests:', data)
      // Process the data to ensure it has the required fields
      const processedRequests = (data || []).map(request => {
        // If the data comes from Supabase with joins, extract the nested data
        if (request.inventory_items && typeof request.inventory_items === 'object') {
          request.item_name = request.inventory_items.name
        }
        if (request.users && typeof request.users === 'object') {
          request.requester_name = request.users.name
        }
        
        // Ensure required fields exist
        return {
          id: request.id,
          item_id: request.item_id,
          item_name: request.item_name || `Item ${request.item_id}`,
          requester_name: request.requester_name || `User ${request.requester_id}`,
          quantity_requested: request.quantity_requested,
          status: request.status,
          request_date: request.request_date,
          department: request.department || 'Unknown',
          ...request
        }
      })
      setRequests(processedRequests)
      }
    } catch (error) {
      console.error('Error in loadRequests:', error)
      setRequests([])
    }
  }

  // Load data from database
  useEffect(() => {
    setIsMounted(true)
    loadData()
  }, [])

  // Prevent hydration issues by only rendering after mount
  if (!isMounted) {
    return null
  }

  const handleAddItemClick = () => {
    if (!formData.name || !formData.description || !formData.quantity) {
      alert('Please fill in all required fields')
      return
    }
    setIsAddConfirmDialogOpen(true)
  }

  const handleAddItem = async () => {
    if (!formData.name || !formData.description || !formData.quantity) return

    const newItem = {
      id: `ITEM${Math.random().toString(36).substr(2, 6).toUpperCase()}`, // Generate unique ID
      name: formData.name,
      description: formData.description,
      quantity: parseInt(formData.quantity),
      category: formData.category,
      unit: formData.unit,
      expiry_date: formData.expiry_date,
      supplier: formData.supplier,
      cost_per_unit: parseFloat(formData.cost_per_unit),
      min_threshold: parseInt(formData.min_threshold) || Math.round(parseInt(formData.quantity) * 0.2),
      created_at: new Date().toISOString()
    }

    try {
      const { data, error } = await inventoryService.addItem(newItem)
      
      if (error) {
        console.error('Error adding item:', error)
        alert('Failed to add item. Please try again.')
        return
      }

      // Add to local state
      setItems([data[0], ...items])
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        quantity: '',
        category: '',
        unit: '',
        expiry_date: '',
        supplier: '',
        cost_per_unit: '',
        min_threshold: ''
      })
      setIsAddDialogOpen(false)
      setIsAddConfirmDialogOpen(false)
      
      alert('Item added successfully!')
    } catch (error) {
      console.error('Error adding item:', error)
      alert('Failed to add item. Please try again.')
    }
  }

  const handleEditItem = (item) => {
    setEditingItem(item)
    setFormData({
      name: item.name,
      description: item.description,
      quantity: item.quantity.toString(),
      category: item.category,
      unit: item.unit,
      expiry_date: item.expiry_date,
      supplier: item.supplier,
      cost_per_unit: item.cost_per_unit.toString(),
      min_threshold: item.min_threshold.toString()
    })
    setIsEditDialogOpen(true)
  }

  const handleUpdateItem = () => {
    if (!editingItem) return

    const updatedItems = items.map(item =>
      item.id === editingItem.id
        ? {
            ...item,
            ...formData,
            quantity: parseInt(formData.quantity) || 0,
            cost_per_unit: parseFloat(formData.cost_per_unit) || 0,
            min_threshold: parseInt(formData.min_threshold) || 0
          }
        : item
    )

    setItems(updatedItems)
    setIsEditDialogOpen(false)
    setEditingItem(null)
    setFormData({
      name: '',
      description: '',
      quantity: '',
      category: '',
      unit: '',
      expiry_date: '',
      supplier: '',
      cost_per_unit: '',
      min_threshold: ''
    })
  }

  const handleApproveRequestClick = (requestId) => {
    const request = requests.find(req => req.id === requestId)
    setRequestToApprove(request)
    setIsConfirmDialogOpen(true)
  }

  const handleApproveRequest = async () => {
    if (!requestToApprove) return
    try {
      // Find the corresponding item
      const item = items.find(item => item.id === requestToApprove.item_id)
      if (!item) {
        alert('Item not found in inventory.')
        return
      }

      // Check if there's enough quantity in stock
      if (item.quantity < requestToApprove.quantity_requested) {
        alert(`Insufficient stock! Available: ${item.quantity}, Requested: ${requestToApprove.quantity_requested}`)
        return
      }

      // Update request status
      const { error: requestError } = await requestService.updateRequestStatus(requestToApprove.id, 'approved')
      
      if (requestError) {
        console.error('Error approving request:', requestError)
        alert('Failed to approve request. Please try again.')
        return
      }

      // Deduct quantity from inventory
      const newQuantity = item.quantity - requestToApprove.quantity_requested
      const { error: inventoryError } = await inventoryService.updateItem(item.id, {
        quantity: newQuantity
      })

      if (inventoryError) {
        console.error('Error updating inventory:', inventoryError)
        alert('Request approved but failed to update inventory. Please update manually.')
      }

      // Update local state for requests
      setRequests(requests.map(req =>
        req.id === requestToApprove.id
          ? { ...req, status: 'approved' }
          : req
      ))

      // Update local state for items
      setItems(items.map(item =>
        item.id === requestToApprove.item_id
          ? { ...item, quantity: newQuantity }
          : item
      ))

      // Close modal and reset state
      setIsConfirmDialogOpen(false)
      setRequestToApprove(null)
      
      alert(`Request approved successfully! ${requestToApprove.quantity_requested} ${item.unit} deducted from inventory.`)
    } catch (error) {
      console.error('Error approving request:', error)
      alert('Failed to approve request. Please try again.')
    }
  }

  const handleRejectRequest = async (requestId) => {
    try {
      const { error } = await requestService.updateRequestStatus(requestId, 'rejected')
      
      if (error) {
        console.error('Error rejecting request:', error)
        alert('Failed to reject request. Please try again.')
        return
      }

      // Update local state
      setRequests(requests.map(req =>
        req.id === requestId
          ? { ...req, status: 'rejected' }
          : req
      ))
      
      alert('Request rejected successfully!')
    } catch (error) {
      console.error('Error rejecting request:', error)
      alert('Failed to reject request. Please try again.')
    }
  }

  const getCategoryColor = (category) => {
    switch (category) {
      case 'medication': return 'bg-blue-100 text-blue-800'
      case 'equipment': return 'bg-green-100 text-green-800'
      case 'supplies': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStockStatus = (quantity, threshold) => {
    if (quantity < threshold) return { status: 'Low Stock', color: 'bg-red-100 text-red-800' }
    if (quantity < threshold * 1.5) return { status: 'Medium', color: 'bg-yellow-100 text-yellow-800' }
    return { status: 'Good', color: 'bg-green-100 text-green-800' }
  }

  const getRequestStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const totalItems = items.length
  const lowStockItems = items.filter(item => item.quantity < item.min_threshold).length
  const pendingRequests = requests.filter(req => req.status === 'pending').length
  const totalValue = items.reduce((sum, item) => sum + (item.quantity * item.cost_per_unit), 0)

  // Filter and sort items
  const filteredItems = items
    .filter(item => 
    item.name.toLowerCase().includes(itemSearchTerm.toLowerCase()) ||
    item.description.toLowerCase().includes(itemSearchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(itemSearchTerm.toLowerCase()) ||
    item.id.toLowerCase().includes(itemSearchTerm.toLowerCase())
  )
    .sort((a, b) => {
      let aValue, bValue
      
      switch (itemSortBy) {
        case 'name':
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
          break
        case 'category':
          aValue = a.category.toLowerCase()
          bValue = b.category.toLowerCase()
          break
        case 'quantity':
          aValue = a.quantity
          bValue = b.quantity
          break
        case 'threshold':
          aValue = a.min_threshold
          bValue = b.min_threshold
          break
        case 'supplier':
          aValue = a.supplier.toLowerCase()
          bValue = b.supplier.toLowerCase()
          break
        case 'unit':
          aValue = a.unit.toLowerCase()
          bValue = b.unit.toLowerCase()
          break
        case 'stock_status':
          const aStockStatus = getStockStatus(a.quantity, a.min_threshold)
          const bStockStatus = getStockStatus(b.quantity, b.min_threshold)
          aValue = aStockStatus.status.toLowerCase()
          bValue = bStockStatus.status.toLowerCase()
          break
        default:
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
      }
      
      if (aValue < bValue) return itemSortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return itemSortOrder === 'asc' ? 1 : -1
      return 0
    })

  // Filter and sort requests
  const filteredPendingRequests = requests
    .filter(req => 
    req.status === 'pending' && (
      req.item_name.toLowerCase().includes(requestSearchTerm.toLowerCase()) ||
      req.requester_name.toLowerCase().includes(requestSearchTerm.toLowerCase()) ||
      req.department.toLowerCase().includes(requestSearchTerm.toLowerCase()) ||
      req.id.toLowerCase().includes(requestSearchTerm.toLowerCase())
    )
  )
    .sort((a, b) => {
      let aValue, bValue
      
      switch (requestSortBy) {
        case 'item_name':
          aValue = a.item_name.toLowerCase()
          bValue = b.item_name.toLowerCase()
          break
        case 'requester_name':
          aValue = a.requester_name.toLowerCase()
          bValue = b.requester_name.toLowerCase()
          break
        case 'department':
          aValue = a.department.toLowerCase()
          bValue = b.department.toLowerCase()
          break
        case 'quantity_requested':
          aValue = a.quantity_requested
          bValue = b.quantity_requested
          break
        case 'request_date':
          aValue = new Date(a.request_date)
          bValue = new Date(b.request_date)
          break
        case 'stock_available':
          const aItem = items.find(item => item.id === a.item_id)
          const bItem = items.find(item => item.id === b.item_id)
          aValue = aItem ? aItem.quantity : 0
          bValue = bItem ? bItem.quantity : 0
          break
        case 'stock_status':
          const aItemForStatus = items.find(item => item.id === a.item_id)
          const bItemForStatus = items.find(item => item.id === b.item_id)
          const aStockStatus = aItemForStatus ? getStockStatus(aItemForStatus.quantity, aItemForStatus.min_threshold) : { status: 'Unknown' }
          const bStockStatus = bItemForStatus ? getStockStatus(bItemForStatus.quantity, bItemForStatus.min_threshold) : { status: 'Unknown' }
          aValue = aStockStatus.status.toLowerCase()
          bValue = bStockStatus.status.toLowerCase()
          break
        default:
          aValue = new Date(a.request_date)
          bValue = new Date(b.request_date)
      }
      
      if (aValue < bValue) return requestSortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return requestSortOrder === 'asc' ? 1 : -1
      return 0
    })

  const filteredApprovedRequests = requests
    .filter(req => 
    req.status === 'approved' && (
      req.item_name.toLowerCase().includes(requestSearchTerm.toLowerCase()) ||
      req.requester_name.toLowerCase().includes(requestSearchTerm.toLowerCase()) ||
      req.department.toLowerCase().includes(requestSearchTerm.toLowerCase()) ||
      req.id.toLowerCase().includes(requestSearchTerm.toLowerCase())
    )
  )
    .sort((a, b) => {
      let aValue, bValue
      
      switch (requestSortBy) {
        case 'item_name':
          aValue = a.item_name.toLowerCase()
          bValue = b.item_name.toLowerCase()
          break
        case 'requester_name':
          aValue = a.requester_name.toLowerCase()
          bValue = b.requester_name.toLowerCase()
          break
        case 'department':
          aValue = a.department.toLowerCase()
          bValue = b.department.toLowerCase()
          break
        case 'quantity_requested':
          aValue = a.quantity_requested
          bValue = b.quantity_requested
          break
        case 'request_date':
          aValue = new Date(a.request_date)
          bValue = new Date(b.request_date)
          break
        default:
          aValue = new Date(a.request_date)
          bValue = new Date(b.request_date)
      }
      
      if (aValue < bValue) return requestSortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return requestSortOrder === 'asc' ? 1 : -1
      return 0
    })

  const handleItemSort = (column) => {
    if (itemSortBy === column) {
      setItemSortOrder(itemSortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setItemSortBy(column)
      setItemSortOrder('asc')
    }
  }

  const handleRequestSort = (column) => {
    if (requestSortBy === column) {
      setRequestSortOrder(requestSortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setRequestSortBy(column)
      setRequestSortOrder('asc')
    }
  }

  return (
    <ClientOnly fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    }>
      <div className="space-y-8" suppressHydrationWarning={true}>
      {/* Dashboard Header */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center justify-between lg:justify-start lg:space-x-4 w-full lg:w-auto">
            {/* Back to Role Selection Button */}
            <Link href="/" className="lg:flex-shrink-0">
              <Button variant="outline" size="sm" className="flex items-center space-x-2">
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Back to Role Selection</span>
              </Button>
            </Link>
            {/* Title Section - Centered on mobile, left on desktop */}
            <div className="text-center lg:text-left lg:flex-1 lg:ml-4">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-2">Supply Chain Officer Dashboard</h1>
              <p className="text-slate-600 text-sm sm:text-lg">Manage procurement, inventory levels, and supply requests</p>
            </div>
          </div>
          {/* Stats on right - hidden on mobile, shown on desktop */}
          <div className="hidden lg:flex items-center space-x-4 flex-shrink-0">
            <div className="text-right">
              <p className="text-sm text-slate-500">Pending Requests</p>
              <p className="text-2xl font-bold text-yellow-600">{pendingRequests}</p>
            </div>
          </div>
        </div>
        {/* Mobile Stats */}
        <div className="lg:hidden mt-4 pt-4 border-t border-slate-200">
          <div className="text-center">
            <p className="text-sm text-slate-500">Pending Requests</p>
            <p className="text-xl font-bold text-yellow-600">{pendingRequests}</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItems}</div>
            <p className="text-xs text-muted-foreground">Inventory items</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Need restocking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{pendingRequests}</div>
            <p className="text-xs text-muted-foreground">Awaiting approval</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total value</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {lowStockItems > 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {lowStockItems} items are below their minimum threshold and need immediate restocking.
          </AlertDescription>
        </Alert>
      )}

      {pendingRequests > 0 && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription>
            {pendingRequests} requests are pending your approval.
          </AlertDescription>
        </Alert>
      )}

      {/* Actions */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Supply Chain Management</h2>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Add Item</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Item</DialogTitle>
              <DialogDescription>
                Add a new item to the inventory system.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Item name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Item description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="min_threshold">Min Threshold</Label>
                  <Input
                    id="min_threshold"
                    type="number"
                    value={formData.min_threshold}
                    onChange={(e) => setFormData({ ...formData, min_threshold: e.target.value })}
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Select value={formData.unit} onValueChange={(value) => setFormData({ ...formData, unit: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tablets">Tablets</SelectItem>
                      <SelectItem value="capsules">Capsules</SelectItem>
                      <SelectItem value="ml">Milliliters (ml)</SelectItem>
                      <SelectItem value="mg">Milligrams (mg)</SelectItem>
                      <SelectItem value="boxes">Boxes</SelectItem>
                      <SelectItem value="vials">Vials</SelectItem>
                      <SelectItem value="syringes">Syringes</SelectItem>
                      <SelectItem value="pieces">Pieces</SelectItem>
                      <SelectItem value="units">Units</SelectItem>
                      <SelectItem value="liters">Liters</SelectItem>
                      <SelectItem value="grams">Grams</SelectItem>
                      <SelectItem value="packs">Packs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="medication">Medication</SelectItem>
                      <SelectItem value="equipment">Equipment</SelectItem>
                      <SelectItem value="supplies">Supplies</SelectItem>
                      <SelectItem value="diagnostic">Diagnostic</SelectItem>
                      <SelectItem value="surgical">Surgical</SelectItem>
                      <SelectItem value="emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expiry_date">Expiry Date</Label>
                  <Input
                    id="expiry_date"
                    type="date"
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cost_per_unit">Cost per Unit ($)</Label>
                  <Input
                    id="cost_per_unit"
                    type="number"
                    step="0.01"
                    value={formData.cost_per_unit}
                    onChange={(e) => setFormData({ ...formData, cost_per_unit: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="supplier">Supplier</Label>
                <Input
                  id="supplier"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  placeholder="Supplier name"
                />
              </div>
              <Button onClick={handleAddItemClick} className="w-full">
                Add Item
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Request Search */}
        <Card className="w-full shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Search className="h-5 w-5 text-slate-400" />
              <Input
                placeholder="Search requests by item, requester, department, or ID..."
                value={requestSearchTerm}
                onChange={(e) => setRequestSearchTerm(e.target.value)}
                className="flex-1"
              />
              {requestSearchTerm && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRequestSearchTerm('')}
                >
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Item Search */}
        <Card className="w-full shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Search className="h-5 w-5 text-slate-400" />
              <Input
                placeholder="Search items by name, description, category, or ID..."
                value={itemSearchTerm}
                onChange={(e) => setItemSearchTerm(e.target.value)}
                className="flex-1"
              />
              {itemSearchTerm && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setItemSearchTerm('')}
                >
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Requests */}
      <Card className="w-full shadow-sm">
        <CardHeader className="pb-4 px-6 pt-6">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-xl">Pending Requests</CardTitle>
              <CardDescription>
                Review and approve supply requests from staff
                {requestSearchTerm && (
                  <span className="ml-2 text-blue-600">
                    ({filteredPendingRequests.length} of {requests.filter(req => req.status === 'pending').length} requests)
                  </span>
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request ID</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('item_name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Item</span>
                    {requestSortBy === 'item_name' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('requester_name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Requester</span>
                    {requestSortBy === 'requester_name' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('department')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Department</span>
                    {requestSortBy === 'department' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead>Description</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('quantity_requested')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Quantity Requested</span>
                    {requestSortBy === 'quantity_requested' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('stock_available')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Stock Available</span>
                    {requestSortBy === 'stock_available' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('stock_status')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Stock Status</span>
                    {requestSortBy === 'stock_status' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                      Loading requests...
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredPendingRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    <Clock className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
                    <p>No pending requests found</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPendingRequests.map((request) => {
                const item = items.find(item => item.id === request.item_id)
                const stockAvailable = item ? item.quantity : 0
                const hasEnoughStock = stockAvailable >= request.quantity_requested
                
                return (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">{request.id}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{request.item_name}</div>
                        <div className="text-sm text-muted-foreground">{request.item_id}</div>
                      </div>
                    </TableCell>
                    <TableCell>{request.requester_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{request.department}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <div className="text-sm text-slate-600 truncate" title={request.reason || 'No description provided'}>
                          {request.reason || 'No description provided'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-center">
                        <div className="font-medium">{request.quantity_requested}</div>
                        <div className="text-sm text-muted-foreground">{item?.unit || 'units'}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-center">
                        <div className={`font-medium ${hasEnoughStock ? 'text-green-600' : 'text-red-600'}`}>
                          {stockAvailable}
                        </div>
                        <div className="text-sm text-muted-foreground">available</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={hasEnoughStock ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                        {hasEnoughStock ? 'Sufficient' : 'Low Stock'}
                      </Badge>
                    </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => handleApproveRequestClick(request.id)}
                        disabled={!hasEnoughStock}
                        className={`${hasEnoughStock ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-400 cursor-not-allowed'}`}
                        title={!hasEnoughStock ? `Insufficient stock. Available: ${stockAvailable}, Requested: ${request.quantity_requested}` : ''}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRejectRequest(request.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Reject
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
                )
              })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Inventory Items */}
      <Card className="w-full shadow-sm">
        <CardHeader className="pb-4 px-6 pt-6">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-xl">Inventory Items</CardTitle>
              <CardDescription>
                Manage inventory levels and thresholds
                {itemSearchTerm && (
                  <span className="ml-2 text-blue-600">
                    ({filteredItems.length} of {totalItems} items)
                  </span>
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleItemSort('name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Name</span>
                    {itemSortBy === 'name' && (
                      <span className="text-xs">
                        {itemSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleItemSort('category')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Category</span>
                    {itemSortBy === 'category' && (
                      <span className="text-xs">
                        {itemSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleItemSort('quantity')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Quantity</span>
                    {itemSortBy === 'quantity' && (
                      <span className="text-xs">
                        {itemSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleItemSort('threshold')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Threshold</span>
                    {itemSortBy === 'threshold' && (
                      <span className="text-xs">
                        {itemSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleItemSort('stock_status')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Stock Status</span>
                    {itemSortBy === 'stock_status' && (
                      <span className="text-xs">
                        {itemSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleItemSort('supplier')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Supplier</span>
                    {itemSortBy === 'supplier' && (
                      <span className="text-xs">
                        {itemSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                      Loading items...
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    <Package className="h-12 w-12 mx-auto mb-4 text-blue-500" />
                    <p>No inventory items found</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item) => {
                const stockStatus = getStockStatus(item.quantity, item.min_threshold)
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.id}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-sm text-muted-foreground">{item.description}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getCategoryColor(item.category)}>
                        {item.category}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{item.min_threshold}</TableCell>
                    <TableCell>
                      <Badge className={stockStatus.color}>
                        {stockStatus.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.supplier}</TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditItem(item)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Approved Requests */}
      <Card className="w-full shadow-sm">
        <CardHeader className="pb-4 px-6 pt-6">
          <CardTitle className="text-xl">Approved Requests</CardTitle>
          <CardDescription>
            Recently approved supply requests from staff
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          {requests.filter(req => req.status === 'approved').length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
              <p>No approved requests yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
              <TableRow>
                <TableHead>Request ID</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Requester</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Quantity Approved</TableHead>
                <TableHead>Approved Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApprovedRequests.map((request) => {
                  const item = items.find(item => item.id === request.item_id)
                  
                  return (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.id}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{request.item_name}</div>
                          <div className="text-sm text-muted-foreground">{request.item_id}</div>
                        </div>
                      </TableCell>
                      <TableCell>{request.requester_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{request.department}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <div className="text-sm text-slate-600 truncate" title={request.reason || 'No description provided'}>
                            {request.reason || 'No description provided'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-center">
                          <div className="font-medium text-green-600">{request.quantity_requested}</div>
                          <div className="text-sm text-muted-foreground">{item?.unit || 'units'}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {request.approved_date ? new Date(request.approved_date).toLocaleDateString() : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Approved
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Item</DialogTitle>
            <DialogDescription>
              Update the details of this inventory item.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Item name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Input
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Item description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-quantity">Quantity</Label>
                <Input
                  id="edit-quantity"
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-min_threshold">Min Threshold</Label>
                <Input
                  id="edit-min_threshold"
                  type="number"
                  value={formData.min_threshold}
                  onChange={(e) => setFormData({ ...formData, min_threshold: e.target.value })}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-unit">Unit</Label>
                <Select value={formData.unit} onValueChange={(value) => setFormData({ ...formData, unit: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tablets">Tablets</SelectItem>
                    <SelectItem value="capsules">Capsules</SelectItem>
                    <SelectItem value="ml">Milliliters (ml)</SelectItem>
                    <SelectItem value="mg">Milligrams (mg)</SelectItem>
                    <SelectItem value="boxes">Boxes</SelectItem>
                    <SelectItem value="vials">Vials</SelectItem>
                    <SelectItem value="syringes">Syringes</SelectItem>
                    <SelectItem value="pieces">Pieces</SelectItem>
                    <SelectItem value="units">Units</SelectItem>
                    <SelectItem value="liters">Liters</SelectItem>
                    <SelectItem value="grams">Grams</SelectItem>
                    <SelectItem value="packs">Packs</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="medication">Medication</SelectItem>
                    <SelectItem value="equipment">Equipment</SelectItem>
                    <SelectItem value="supplies">Supplies</SelectItem>
                    <SelectItem value="diagnostic">Diagnostic</SelectItem>
                    <SelectItem value="surgical">Surgical</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-expiry_date">Expiry Date</Label>
                <Input
                  id="edit-expiry_date"
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-cost_per_unit">Cost per Unit ($)</Label>
                <Input
                  id="edit-cost_per_unit"
                  type="number"
                  step="0.01"
                  value={formData.cost_per_unit}
                  onChange={(e) => setFormData({ ...formData, cost_per_unit: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-supplier">Supplier</Label>
              <Input
                id="edit-supplier"
                value={formData.supplier}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                placeholder="Supplier name"
              />
            </div>
            <Button onClick={handleUpdateItem} className="w-full">
              Update Item
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Modal */}
      <Dialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Approval</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this request? This action will deduct the requested quantity from inventory.
            </DialogDescription>
          </DialogHeader>
          {requestToApprove && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Request Details:</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Item:</span>
                    <span className="font-medium">{requestToApprove.item_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Requester:</span>
                    <span className="font-medium">{requestToApprove.requester_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Department:</span>
                    <span className="font-medium">{requestToApprove.department}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Quantity Requested:</span>
                    <span className="font-medium text-green-600">{requestToApprove.quantity_requested}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Current Stock:</span>
                    <span className="font-medium">
                      {items.find(item => item.id === requestToApprove.item_id)?.quantity || 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">After Approval:</span>
                    <span className="font-medium text-blue-600">
                      {(items.find(item => item.id === requestToApprove.item_id)?.quantity || 0) - requestToApprove.quantity_requested}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  onClick={() => {
                    setIsConfirmDialogOpen(false)
                    setRequestToApprove(null)
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleApproveRequest}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Approve Request
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Item Confirmation Modal */}
      <Dialog open={isAddConfirmDialogOpen} onOpenChange={setIsAddConfirmDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Add Item</DialogTitle>
            <DialogDescription>
              Please review the item details before adding to the inventory.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-slate-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Item Details:</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Name:</span>
                  <span className="font-medium">{formData.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Description:</span>
                  <span className="font-medium">{formData.description}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Quantity:</span>
                  <span className="font-medium text-blue-600">{formData.quantity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Unit:</span>
                  <span className="font-medium">{formData.unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Category:</span>
                  <span className="font-medium">{formData.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Supplier:</span>
                  <span className="font-medium">{formData.supplier || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Cost per Unit:</span>
                  <span className="font-medium">${formData.cost_per_unit || '0.00'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Min Threshold:</span>
                  <span className="font-medium">{formData.min_threshold || '0'}</span>
                </div>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => setIsAddConfirmDialogOpen(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddItem}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </ClientOnly>
  )
}
