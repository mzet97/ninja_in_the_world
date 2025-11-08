'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ShoppingCart, Search, Plus, Coins, Package, Filter, RefreshCw } from 'lucide-react'

interface MarketplaceItem {
  id: string
  nome: string
  tipo: string
  descricao: string
  preco: number
  quantidade: number
  categoria: string
  vendedor: {
    nome: string
    nivel: number
  }
  created_at: string
}

export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [purchaseLoading, setPurchaseLoading] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    category: '',
    search: '',
    minPrice: '',
    maxPrice: ''
  })
  const [showFilters, setShowFilters] = useState(false)
  const [showSellForm, setShowSellForm] = useState(false)
  const [sellForm, setSellForm] = useState({
    itemName: '',
    itemType: '',
    description: '',
    price: '',
    quantity: '1'
  })

  useEffect(() => {
    fetchItems()
  }, [])

  const fetchItems = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filters.category) params.append('category', filters.category)
      if (filters.search) params.append('search', filters.search)
      if (filters.minPrice) params.append('minPrice', filters.minPrice)
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice)

      const response = await fetch(`/api/marketplace?${params}`)
      if (!response.ok) throw new Error('Failed to fetch items')
      
      const data = await response.json()
      setItems(data.items)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load marketplace')
    } finally {
      setLoading(false)
    }
  }

  const handlePurchase = async (itemId: string) => {
    try {
      setPurchaseLoading(itemId)
      
      const response = await fetch('/api/marketplace/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Purchase failed')
      }

      const result = await response.json()
      
      // Remove purchased item from list
      setItems(items.filter(item => item.id !== itemId))
      
      setError(null)
      alert(result.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase failed')
    } finally {
      setPurchaseLoading(null)
    }
  }

  const handleSellItem = async () => {
    try {
      if (!sellForm.itemName || !sellForm.itemType || !sellForm.description || !sellForm.price) {
        setError('Please fill all required fields')
        return
      }

      const response = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: sellForm.itemName,
          itemType: sellForm.itemType,
          description: sellForm.description,
          price: parseInt(sellForm.price),
          quantity: parseInt(sellForm.quantity)
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to list item')
      }

      const result = await response.json()
      
      // Reset form and close
      setSellForm({ itemName: '', itemType: '', description: '', price: '', quantity: '1' })
      setShowSellForm(false)
      
      // Refresh items
      fetchItems()
      
      setError(null)
      alert(result.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to list item')
    }
  }

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      equipment: 'bg-blue-100 text-blue-800',
      consumable: 'bg-green-100 text-green-800',
      material: 'bg-yellow-100 text-yellow-800',
      jutsu: 'bg-purple-100 text-purple-800',
      special: 'bg-red-100 text-red-800',
      misc: 'bg-gray-100 text-gray-800'
    }
    return colors[category] || colors.misc
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Marketplace</CardTitle>
            <CardDescription>Loading marketplace items...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold">Marketplace</CardTitle>
              <CardDescription>
                Buy and sell items with other ninja
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => setShowSellForm(!showSellForm)}
                variant="outline"
              >
                <Plus className="w-4 h-4 mr-2" />
                Sell Item
              </Button>
              <Button
                onClick={() => setShowFilters(!showFilters)}
                variant="outline"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>
              <Button
                onClick={fetchItems}
                variant="outline"
                size="icon"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Sell Form */}
          {showSellForm && (
            <Card className="mb-6 bg-gray-50">
              <CardHeader>
                <CardTitle>List Item for Sale</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    placeholder="Item Name"
                    value={sellForm.itemName}
                    onChange={(e) => setSellForm({...sellForm, itemName: e.target.value})}
                  />
                  <Select value={sellForm.itemType} onValueChange={(value) => setSellForm({...sellForm, itemType: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Item Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weapon">Weapon</SelectItem>
                      <SelectItem value="armor">Armor</SelectItem>
                      <SelectItem value="accessory">Accessory</SelectItem>
                      <SelectItem value="consumable">Consumable</SelectItem>
                      <SelectItem value="material">Material</SelectItem>
                      <SelectItem value="scroll">Scroll</SelectItem>
                      <SelectItem value="artifact">Artifact</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Description"
                    value={sellForm.description}
                    onChange={(e) => setSellForm({...sellForm, description: e.target.value})}
                  />
                  <Input
                    type="number"
                    placeholder="Price (coins)"
                    value={sellForm.price}
                    onChange={(e) => setSellForm({...sellForm, price: e.target.value})}
                  />
                  <Input
                    type="number"
                    placeholder="Quantity"
                    value={sellForm.quantity}
                    onChange={(e) => setSellForm({...sellForm, quantity: e.target.value})}
                  />
                  <div className="flex space-x-2">
                    <Button onClick={handleSellItem} className="flex-1">
                      List Item
                    </Button>
                    <Button 
                      onClick={() => setShowSellForm(false)} 
                      variant="outline"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Filters */}
          {showFilters && (
            <Card className="mb-6 bg-gray-50">
              <CardHeader>
                <CardTitle>Filters</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Input
                    placeholder="Search items..."
                    value={filters.search}
                    onChange={(e) => setFilters({...filters, search: e.target.value})}
                  />
                  <Select value={filters.category} onValueChange={(value) => setFilters({...filters, category: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Categories</SelectItem>
                      <SelectItem value="equipment">Equipment</SelectItem>
                      <SelectItem value="consumable">Consumable</SelectItem>
                      <SelectItem value="material">Material</SelectItem>
                      <SelectItem value="jutsu">Jutsu</SelectItem>
                      <SelectItem value="special">Special</SelectItem>
                      <SelectItem value="misc">Misc</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    placeholder="Min Price"
                    value={filters.minPrice}
                    onChange={(e) => setFilters({...filters, minPrice: e.target.value})}
                  />
                  <Input
                    type="number"
                    placeholder="Max Price"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
                  />
                </div>
                <div className="flex justify-end mt-4">
                  <Button onClick={fetchItems}>
                    <Search className="w-4 h-4 mr-2" />
                    Apply Filters
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Items Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.length === 0 ? (
              <div className="col-span-full text-center py-8">
                <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No items available in the marketplace</p>
              </div>
            ) : (
              items.map((item) => (
                <Card key={item.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{item.nome}</CardTitle>
                      <Badge className={getCategoryColor(item.categoria)}>
                        {item.categoria}
                      </Badge>
                    </div>
                    <CardDescription>{item.descricao}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Type:</span>
                        <span className="text-sm font-medium">{item.tipo}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Quantity:</span>
                        <span className="text-sm font-medium">{item.quantidade}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Seller:</span>
                        <span className="text-sm font-medium">{item.vendedor.nome} (Lv.{item.vendedor.nivel})</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Listed:</span>
                        <span className="text-sm text-gray-500">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="flex items-center space-x-1">
                          <Coins className="w-4 h-4 text-yellow-500" />
                          <span className="font-bold text-lg">{item.preco}</span>
                        </div>
                        <Button
                          onClick={() => handlePurchase(item.id)}
                          disabled={purchaseLoading === item.id}
                          size="sm"
                        >
                          <ShoppingCart className="w-4 h-4 mr-1" />
                          {purchaseLoading === item.id ? 'Buying...' : 'Buy'}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}