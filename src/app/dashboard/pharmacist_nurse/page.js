'use client'

import { useState, useEffect } from 'react'

// Force dynamic rendering to prevent prerendering issues
export const dynamic = 'force-dynamic'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { inventoryService, requestService } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  Search
} from 'lucide-react'

export default function PharmacistNurseDashboard() {
  const [items, setItems] = useState([])
  const [myRequests, setMyRequests] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [requestForm, setRequestForm] = useState({
    quantity: '',
    department: '',
    reason: ''
  })

  // Load data from database
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    await Promise.all([loadItems(), loadMyRequests()])
  }

  const loadItems = async () => {
    const { data, error } = await inventoryService.getItems()
    if (error) {
      console.error('Error loading items:', error)
      // Fallback to mock data
      setItems([
        {
          id: 'ITEM001',
          name: 'Paracetamol 500mg',
          description: 'Pain relief medication',
          quantity: 500,
          category: 'medication',
          unit: 'tablets',
          expiry_date: '2025-12-31',
          supplier: 'MedSupply Co.',
          cost_per_unit: 0.25,
          min_threshold: 100
        },
        {
          id: 'ITEM002',
          name: 'Surgical Gloves',
          description: 'Disposable surgical gloves',
          quantity: 1000,
          category: 'equipment',
          unit: 'pairs',
          expiry_date: '2026-06-30',
          supplier: 'MedEquip Inc.',
          cost_per_unit: 0.15,
          min_threshold: 200
        },
        {
          id: 'ITEM003',
          name: 'Bandages',
          description: 'Sterile bandages for wound care',
          quantity: 50,
          category: 'supplies',
          unit: 'boxes',
          expiry_date: '2025-08-15',
          supplier: 'HealthSupply Ltd.',
          cost_per_unit: 2.50,
          min_threshold: 75
        },
        {
          id: 'ITEM004',
          name: 'Insulin Vials',
          description: 'Fast-acting insulin for diabetes',
          quantity: 50,
          category: 'medication',
          unit: 'vials',
          expiry_date: '2025-03-20',
          supplier: 'PharmaCorp',
          cost_per_unit: 15.00,
          min_threshold: 10
        },
        {
          id: 'ITEM005',
          name: 'Syringes 10ml',
          description: 'Sterile disposable syringes',
          quantity: 300,
          category: 'equipment',
          unit: 'pieces',
          expiry_date: '2026-01-10',
          supplier: 'MedEquip Inc.',
          cost_per_unit: 0.75,
          min_threshold: 50
        }
      ])
    } else {
      setItems(data || [])
    }
  }

  const loadMyRequests = async () => {
    // Get current user ID from session
    const userData = sessionStorage.getItem('user')
    const currentUser = userData ? JSON.parse(userData) : null
    
    if (!currentUser) {
      // Fallback to mock data
      setMyRequests([
        {
          id: 'REQ001',
          item_name: 'Paracetamol 500mg',
          quantity_requested: 50,
          status: 'pending',
          request_date: '2024-01-20',
          department: 'pharmacy',
          reason: 'Patient prescriptions'
        },
        {
          id: 'REQ002',
          item_name: 'Surgical Gloves',
          quantity_requested: 100,
          status: 'approved',
          request_date: '2024-01-19',
          department: 'emergency',
          reason: 'Emergency procedures'
        },
        {
          id: 'REQ003',
          item_name: 'Bandages',
          quantity_requested: 25,
          status: 'rejected',
          request_date: '2024-01-18',
          department: 'surgery',
          reason: 'Surgical wound care'
        }
      ])
      return
    }

    const { data, error } = await requestService.getRequests()
    if (error) {
      console.error('Error loading requests:', error)
      // Fallback to mock data
      setMyRequests([
        {
          id: 'REQ001',
          item_name: 'Paracetamol 500mg',
          quantity_requested: 50,
          status: 'pending',
          request_date: '2024-01-20',
          department: 'pharmacy',
          reason: 'Patient prescriptions'
        },
        {
          id: 'REQ002',
          item_name: 'Surgical Gloves',
          quantity_requested: 100,
          status: 'approved',
          request_date: '2024-01-19',
          department: 'emergency',
          reason: 'Emergency procedures'
        },
        {
          id: 'REQ003',
          item_name: 'Bandages',
          quantity_requested: 25,
          status: 'rejected',
          request_date: '2024-01-18',
          department: 'surgery',
          reason: 'Surgical wound care'
        }
      ])
    } else {
      // Filter requests for current user
      const userRequests = data?.filter(req => req.requester_id === currentUser.id) || []
      setMyRequests(userRequests)
    }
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
      id: `REQ${String(Date.now()).slice(-6)}`, // Generate unique ID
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

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const pendingRequests = myRequests.filter(req => req.status === 'pending').length
  const approvedRequests = myRequests.filter(req => req.status === 'approved').length

  return (
    <div className="space-y-8">
      {/* Dashboard Header */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Pharmacist / Nurse Dashboard</h1>
            <p className="text-slate-600 text-lg">Request supplies and manage medical inventory for patient care</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm text-slate-500">My Pending Requests</p>
              <p className="text-2xl font-bold text-yellow-600">{pendingRequests}</p>
            </div>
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
                <TableHead>Item</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myRequests.map((request) => (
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
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Available</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Stock Status</TableHead>
                <TableHead>Expiry Date</TableHead>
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
              <Input
                id="department"
                value={requestForm.department}
                onChange={(e) => setRequestForm({ ...requestForm, department: e.target.value })}
                placeholder="e.g., pharmacy, emergency, surgery"
              />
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
            
            <Button onClick={handleSubmitRequest} className="w-full">
              Submit Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
