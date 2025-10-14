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
  Package, 
  ClipboardList,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  ArrowLeft
} from 'lucide-react'
import Link from 'next/link'

export default function PharmacistNurseDashboard() {
  const [items, setItems] = useState([])
  const [myRequests, setMyRequests] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isMounted, setIsMounted] = useState(false)
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState('asc')
  const [requestSortBy, setRequestSortBy] = useState('request_date')
  const [requestSortOrder, setRequestSortOrder] = useState('desc')
  const [requestForm, setRequestForm] = useState({
    quantity: '',
    department: '',
    reason: ''
  })

  const loadData = async () => {
    setIsLoading(true)
    try {
    await Promise.all([loadItems(), loadMyRequests()])
    } finally {
      setIsLoading(false)
    }
  }

  const loadItems = async () => {
    const { data, error } = await inventoryService.getItems()
    if (error) {
      console.error('Error loading items:', error)
      setItems([])
    } else {
      setItems(data || [])
    }
  }

  const loadMyRequests = async () => {
    // Get current user ID from session
    const userData = sessionStorage.getItem('user')
    const currentUser = userData ? JSON.parse(userData) : null
    
    if (!currentUser) {
      setMyRequests([])
      return
    }

    const { data, error } = await requestService.getRequests()
    if (error) {
      console.error('Error loading requests:', error)
      setMyRequests([])
    } else {
      // Process the data to ensure it has the required fields
      const processedRequests = (data || []).map(request => {
        // If the data comes from Supabase with joins, extract the nested data
        if (request.inventory_items && typeof request.inventory_items === 'object') {
          request.item_name = request.inventory_items.name
        }
        
        // Ensure required fields exist
        return {
          id: request.id,
          item_id: request.item_id,
          item_name: request.item_name || `Item ${request.item_id}`,
          quantity_requested: request.quantity_requested,
          status: request.status,
          request_date: request.request_date,
          department: request.department || 'Unknown',
          reason: request.reason || 'No reason provided',
          ...request
        }
      })
      
      // Filter requests for current user
      const userRequests = processedRequests.filter(req => req.requester_id === currentUser.id)
      setMyRequests(userRequests)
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

  const handleRequestItem = (item) => {
    setSelectedItem(item)
    setRequestForm({
      quantity: '',
      department: '',
      reason: ''
    })
    setIsRequestDialogOpen(true)
  }

  const handleSubmitRequestClick = () => {
    if (!requestForm.quantity || !requestForm.department || !requestForm.reason) {
      alert('Please fill in all required fields')
      return
    }
    setIsConfirmDialogOpen(true)
  }

  const handleSubmitRequest = async () => {
    if (!requestForm.quantity || !requestForm.department || !requestForm.reason) return

    // Get current user ID from session
    const userData = sessionStorage.getItem('user')
    const currentUser = userData ? JSON.parse(userData) : null

    if (!currentUser) {
      alert('User session not found. Please log in again.')
      return
    }

    const newRequest = {
      id: `REQ${Math.random().toString(36).substr(2, 6).toUpperCase()}`, // Generate unique ID
      item_id: selectedItem.id,
      requester_id: currentUser.id,
      quantity_requested: parseInt(requestForm.quantity),
      status: 'pending',
      request_date: new Date().toISOString(),
      department: requestForm.department,
      reason: requestForm.reason
    }

    try {
      const { data, error } = await requestService.addRequest(newRequest)
      
      if (error) {
        console.error('Error submitting request:', error)
        alert('Failed to submit request. Please try again.')
        return
      }

      // Add to local state with proper formatting for display
      const displayRequest = {
        id: newRequest.id,
        item_name: selectedItem.name,
        quantity_requested: newRequest.quantity_requested,
        status: newRequest.status,
        request_date: newRequest.request_date.split('T')[0],
        department: newRequest.department,
        reason: newRequest.reason
      }
      
      setMyRequests([displayRequest, ...myRequests])
      setIsRequestDialogOpen(false)
      setIsConfirmDialogOpen(false)
      setSelectedItem(null)
      setRequestForm({
        quantity: '',
        department: '',
        reason: ''
      })
      
      alert('Request submitted successfully!')
    } catch (error) {
      console.error('Error submitting request:', error)
      alert('Failed to submit request. Please try again.')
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

  const getRequestStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getRequestStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />
      case 'approved': return <CheckCircle className="h-4 w-4" />
      case 'rejected': return <XCircle className="h-4 w-4" />
      default: return null
    }
  }

  const getStockStatus = (quantity, threshold) => {
    if (quantity < threshold) return { status: 'Low Stock', color: 'bg-red-100 text-red-800' }
    if (quantity < threshold * 1.5) return { status: 'Medium', color: 'bg-yellow-100 text-yellow-800' }
    return { status: 'Available', color: 'bg-green-100 text-green-800' }
  }

  const filteredItems = items
    .filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  )
    .sort((a, b) => {
      let aValue, bValue
      
      switch (sortBy) {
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
        case 'expiry':
          aValue = new Date(a.expiry_date)
          bValue = new Date(b.expiry_date)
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
      
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

  const sortedRequests = myRequests.sort((a, b) => {
    let aValue, bValue
    
    switch (requestSortBy) {
      case 'item_name':
        aValue = a.item_name.toLowerCase()
        bValue = b.item_name.toLowerCase()
        break
      case 'quantity_requested':
        aValue = a.quantity_requested
        bValue = b.quantity_requested
        break
      case 'department':
        aValue = a.department.toLowerCase()
        bValue = b.department.toLowerCase()
        break
      case 'status':
        aValue = a.status.toLowerCase()
        bValue = b.status.toLowerCase()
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

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('asc')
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

  const pendingRequests = myRequests.filter(req => req.status === 'pending').length
  const approvedRequests = myRequests.filter(req => req.status === 'approved').length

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
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-2">Pharmacist / Nurse Dashboard</h1>
              <p className="text-slate-600 text-sm sm:text-lg">Request supplies and manage medical inventory for patient care</p>
            </div>
          </div>
          {/* Stats on right - hidden on mobile, shown on desktop */}
          <div className="hidden lg:flex items-center space-x-4 flex-shrink-0">
            <div className="text-right">
              <p className="text-sm text-slate-500">My Pending Requests</p>
              <p className="text-2xl font-bold text-yellow-600">{pendingRequests}</p>
            </div>
          </div>
        </div>
        {/* Mobile Stats */}
        <div className="lg:hidden mt-4 pt-4 border-t border-slate-200">
          <div className="text-center">
            <p className="text-sm text-slate-500">My Pending Requests</p>
            <p className="text-xl font-bold text-yellow-600">{pendingRequests}</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{items.length}</div>
            <p className="text-xs text-muted-foreground">Total items</p>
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
            <CardTitle className="text-sm font-medium">Approved Requests</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{approvedRequests}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <Package className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {items.filter(item => item.quantity < item.min_threshold).length}
            </div>
            <p className="text-xs text-muted-foreground">Need restocking</p>
          </CardContent>
        </Card>
      </div>

      {/* My Requests */}
      <Card className="w-full shadow-sm">
        <CardHeader className="pb-4 px-6 pt-6">
          <CardTitle className="text-xl">My Requests</CardTitle>
          <CardDescription>
            Track your supply requests and their status
          </CardDescription>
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
                  onClick={() => handleRequestSort('quantity_requested')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Quantity</span>
                    {requestSortBy === 'quantity_requested' && (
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
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('status')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Status</span>
                    {requestSortBy === 'status' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleRequestSort('request_date')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Date</span>
                    {requestSortBy === 'request_date' && (
                      <span className="text-xs">
                        {requestSortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.id}</TableCell>
                  <TableCell>{request.item_name}</TableCell>
                  <TableCell>{request.quantity_requested}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{request.department}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {getRequestStatusIcon(request.status)}
                      <Badge className={getRequestStatusColor(request.status)}>
                        {request.status}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>{request.request_date}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Inventory Search and Browse */}
      <Card className="w-full shadow-sm">
        <CardHeader className="pb-4 px-6 pt-6">
          <CardTitle className="text-xl">Available Inventory</CardTitle>
          <CardDescription>
            Search and request supplies from the available inventory
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search items by name, description, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Items Table */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Name</span>
                    {sortBy === 'name' && (
                      <span className="text-xs">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('category')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Category</span>
                    {sortBy === 'category' && (
                      <span className="text-xs">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('quantity')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Available</span>
                    {sortBy === 'quantity' && (
                      <span className="text-xs">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('unit')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Unit</span>
                    {sortBy === 'unit' && (
                      <span className="text-xs">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('stock_status')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Stock Status</span>
                    {sortBy === 'stock_status' && (
                      <span className="text-xs">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-gray-50 select-none"
                  onClick={() => handleSort('expiry')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Expiry Date</span>
                    {sortBy === 'expiry' && (
                      <span className="text-xs">
                        {sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => {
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
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>
                      <Badge className={stockStatus.color}>
                        {stockStatus.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.expiry_date}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handleRequestItem(item)}
                        disabled={item.quantity === 0}
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Request
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Request Dialog */}
      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request Item</DialogTitle>
            <DialogDescription>
              Submit a request for {selectedItem?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={requestForm.quantity}
                onChange={(e) => setRequestForm({ ...requestForm, quantity: e.target.value })}
                placeholder="Enter quantity needed"
                max={selectedItem?.quantity}
              />
              <p className="text-xs text-muted-foreground">
                Available: {selectedItem?.quantity} {selectedItem?.unit}
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Select value={requestForm.department} onValueChange={(value) => setRequestForm({ ...requestForm, department: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pharmacy">Pharmacy</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                  <SelectItem value="surgery">Surgery</SelectItem>
                  <SelectItem value="cardiology">Cardiology</SelectItem>
                  <SelectItem value="neurology">Neurology</SelectItem>
                  <SelectItem value="orthopedics">Orthopedics</SelectItem>
                  <SelectItem value="pediatrics">Pediatrics</SelectItem>
                  <SelectItem value="oncology">Oncology</SelectItem>
                  <SelectItem value="intensive_care">Intensive Care</SelectItem>
                  <SelectItem value="radiology">Radiology</SelectItem>
                  <SelectItem value="laboratory">Laboratory</SelectItem>
                  <SelectItem value="nursing">Nursing</SelectItem>
                  <SelectItem value="administration">Administration</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Request</Label>
              <Input
                id="reason"
                value={requestForm.reason}
                onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
                placeholder="Brief description of why you need this item"
              />
            </div>
            
            <Button onClick={handleSubmitRequestClick} className="w-full">
              Submit Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Modal */}
      <Dialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Request Submission</DialogTitle>
            <DialogDescription>
              Please review your request details before submitting to the supply chain officer.
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Request Details:</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Item:</span>
                    <span className="font-medium">{selectedItem.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Quantity:</span>
                    <span className="font-medium text-blue-600">{requestForm.quantity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Department:</span>
                    <span className="font-medium">{requestForm.department}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Reason:</span>
                    <span className="font-medium">{requestForm.reason}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Available Stock:</span>
                    <span className="font-medium">{selectedItem.quantity} {selectedItem.unit}</span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  onClick={() => setIsConfirmDialogOpen(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmitRequest}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  Submit Request
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
    </ClientOnly>
  )
}
