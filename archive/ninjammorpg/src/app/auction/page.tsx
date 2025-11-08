'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Auction, Clock, Coins, Trophy, Gavel, Plus } from 'lucide-react'

interface AuctionItem {
  id: string
  lance_inicial: number
  lance_atual: number
  data_inicio: string
  data_fim: string
  status: string
  item: {
    nome: string
    tipo: string
    descricao: string
    vendedor: {
      nome: string
      nivel: number
    }
  }
  lances: Array<{ count: number }>
}

export default function AuctionPage() {
  const [auctions, setAuctions] = useState<AuctionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [bidLoading, setBidLoading] = useState<string | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [bidAmounts, setBidAmounts] = useState<{ [key: string]: string }>({})

  useEffect(() => {
    fetchAuctions()
  }, [])

  const fetchAuctions = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/auction')
      if (!response.ok) throw new Error('Failed to fetch auctions')
      
      const data = await response.json()
      setAuctions(data.auctions)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load auctions')
    } finally {
      setLoading(false)
    }
  }

  const handleBid = async (auctionId: string) => {
    try {
      const bidAmount = parseInt(bidAmounts[auctionId])
      if (!bidAmount || bidAmount <= 0) {
        setError('Please enter a valid bid amount')
        return
      }

      setBidLoading(auctionId)
      
      const response = await fetch('/api/auction/bid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auctionId, bidAmount })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Bid failed')
      }

      const result = await response.json()
      
      // Refresh auctions
      fetchAuctions()
      
      // Clear bid amount
      setBidAmounts({ ...bidAmounts, [auctionId]: '' })
      
      setError(null)
      alert(result.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bid failed')
    } finally {
      setBidLoading(null)
    }
  }

  const getTimeRemaining = (endTime: string) => {
    const end = new Date(endTime)
    const now = new Date()
    const diff = end.getTime() - now.getTime()
    
    if (diff <= 0) return 'Ended'
    
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  const getAuctionStatus = (endTime: string) => {
    const end = new Date(endTime)
    const now = new Date()
    return end.getTime() > now.getTime() ? 'active' : 'ended'
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Auction House</CardTitle>
            <CardDescription>Loading auctions...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="h-40 bg-gray-200 rounded"></div>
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
              <CardTitle className="text-3xl font-bold">Auction House</CardTitle>
              <CardDescription>
                Bid on rare items and equipment
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => setShowCreateForm(!showCreateForm)}
                variant="outline"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Auction
              </Button>
              <Button
                onClick={fetchAuctions}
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

          {/* Create Auction Form */}
          {showCreateForm && (
            <Card className="mb-6 bg-gray-50">
              <CardHeader>
                <CardTitle>Create New Auction</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input placeholder="Item Name" />
                  <Input type="number" placeholder="Starting Bid" />
                  <Input type="number" placeholder="Duration (hours)" defaultValue="24" />
                  <Input placeholder="Item Description" className="md:col-span-3" />
                  <div className="md:col-span-3 flex space-x-2">
                    <Button className="flex-1">
                      Create Auction
                    </Button>
                    <Button 
                      onClick={() => setShowCreateForm(false)} 
                      variant="outline"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Active Auctions */}
          <div className="space-y-4">
            {auctions.length === 0 ? (
              <div className="text-center py-8">
                <Auction className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No active auctions at the moment</p>
              </div>
            ) : (
              auctions.map((auction) => {
                const status = getAuctionStatus(auction.data_fim)
                const timeRemaining = getTimeRemaining(auction.data_fim)
                
                return (
                  <Card key={auction.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{auction.item.nome}</CardTitle>
                        <Badge className={status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                          {status === 'active' ? 'Active' : 'Ended'}
                        </Badge>
                      </div>
                      <CardDescription>{auction.item.descricao}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{auction.lance_atual}</div>
                          <div className="text-sm text-gray-600">Current Bid</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{auction.lances[0]?.count || 0}</div>
                          <div className="text-sm text-gray-600">Total Bids</div>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <Clock className="w-4 h-4 text-orange-500" />
                            <span className="text-lg font-bold text-orange-600">{timeRemaining}</span>
                          </div>
                          <div className="text-sm text-gray-600">Time Left</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between mb-4">
                        <div className="text-sm text-gray-600">
                          Seller: <span className="font-medium">{auction.item.vendedor.nome}</span> (Lv.{auction.item.vendedor.nivel})
                        </div>
                        <div className="text-sm text-gray-600">
                          Started: {new Date(auction.data_inicio).toLocaleDateString()}
                        </div>
                      </div>

                      {status === 'active' && (
                        <div className="flex space-x-2">
                          <Input
                            type="number"
                            placeholder={`Min bid: ${auction.lance_atual + 1}`}
                            value={bidAmounts[auction.id] || ''}
                            onChange={(e) => setBidAmounts({...bidAmounts, [auction.id]: e.target.value})}
                            className="flex-1"
                          />
                          <Button
                            onClick={() => handleBid(auction.id)}
                            disabled={bidLoading === auction.id}
                          >
                            <Gavel className="w-4 h-4 mr-2" />
                            {bidLoading === auction.id ? 'Placing Bid...' : 'Place Bid'}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}