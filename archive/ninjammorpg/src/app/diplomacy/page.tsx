'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Handshake, Swords, Shield, Heart, Users, Crown, Plus, RefreshCw } from 'lucide-react'

interface DiplomacyRelation {
  id: string
  tipo_relacao: 'alliance' | 'war' | 'neutral' | 'trade'
  vilarejo_alvo: {
    nome: string
    simbolo: string
  }
  vilarejo_origem: {
    nome: string
    simbolo: string
  }
}

interface DiplomacyResponse {
  relations: DiplomacyRelation[]
  availableVillages: Array<{
    id: string
    nome: string
    simbolo: string
  }>
  userVillageId: string
}

const relationIcons = {
  alliance: Handshake,
  war: Swords,
  neutral: Shield,
  trade: Heart
}

const relationColors = {
  alliance: 'text-green-600 bg-green-100',
  war: 'text-red-600 bg-red-100',
  neutral: 'text-gray-600 bg-gray-100',
  trade: 'text-blue-600 bg-blue-100'
}

export default function DiplomacyPage() {
  const [diplomacyData, setDiplomacyData] = useState<DiplomacyResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [selectedVillage, setSelectedVillage] = useState<string>('')
  const [selectedRelation, setSelectedRelation] = useState<string>('')

  useEffect(() => {
    fetchDiplomacy()
  }, [])

  const fetchDiplomacy = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/diplomacy')
      if (!response.ok) throw new Error('Failed to fetch diplomacy')
      
      const data = await response.json()
      setDiplomacyData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load diplomacy')
    } finally {
      setLoading(false)
    }
  }

  const handleDiplomacyAction = async (action: string, targetVillageId?: string, relationType?: string) => {
    try {
      setActionLoading(action)
      
      const response = await fetch('/api/diplomacy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          targetVillageId: targetVillageId || selectedVillage, 
          action,
          relationType: relationType || selectedRelation
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to perform action')
      }

      const result = await response.json()
      
      // Refresh diplomacy data
      await fetchDiplomacy()
      
      // Reset form
      setSelectedVillage('')
      setSelectedRelation('')
      
      // Show success message
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Village Diplomacy</CardTitle>
            <CardDescription>Loading diplomatic relations...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="h-24 bg-gray-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error && !diplomacyData) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold">Village Diplomacy</CardTitle>
              <CardDescription>
                Manage diplomatic relations between villages
              </CardDescription>
            </div>
            <Handshake className="h-8 w-8 text-gray-400" />
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Current Relations */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-4">Current Diplomatic Relations</h3>
            <div className="space-y-3">
              {diplomacyData?.relations.length === 0 ? (
                <Alert>
                  <AlertDescription>
                    No diplomatic relations established yet. Use the form below to create new relations.
                  </AlertDescription>
                </Alert>
              ) : (
                diplomacyData?.relations.map((relation) => {
                  const Icon = relationIcons[relation.tipo_relacao]
                  const isOutgoing = relation.vilarejo_origem.id === diplomacyData.userVillageId
                  const otherVillage = isOutgoing ? relation.vilarejo_alvo : relation.vilarejo_origem
                  
                  return (
                    <Card key={relation.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="text-2xl">{otherVillage.simbolo}</div>
                          <div>
                            <div className="font-medium">{otherVillage.nome}</div>
                            <Badge className={relationColors[relation.tipo_relacao]}>
                              <Icon className="w-3 h-3 mr-1" />
                              {relation.tipo_relacao.charAt(0).toUpperCase() + relation.tipo_relacao.slice(1)}
                            </Badge>
                          </div>
                        </div>
                        <div className="space-x-2">
                          <Button
                            onClick={() => handleDiplomacyAction('change', relation.vilarejo_alvo.id, 'alliance')}
                            disabled={actionLoading === 'change'}
                            variant="outline"
                            size="sm"
                          >
                            Alliance
                          </Button>
                          <Button
                            onClick={() => handleDiplomacyAction('change', relation.vilarejo_alvo.id, 'war')}
                            disabled={actionLoading === 'change'}
                            variant="outline"
                            size="sm"
                            className="text-red-600"
                          >
                            War
                          </Button>
                          <Button
                            onClick={() => handleDiplomacyAction('break', relation.vilarejo_alvo.id)}
                            disabled={actionLoading === 'break'}
                            variant="destructive"
                            size="sm"
                          >
                            Break
                          </Button>
                        </div>
                      </div>
                    </Card>
                  )
                })
              )}
            </div>
          </div>

          {/* New Diplomatic Relation */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold mb-4">Establish New Relation</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Village
                </label>
                <Select value={selectedVillage} onValueChange={setSelectedVillage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a village" />
                  </SelectTrigger>
                  <SelectContent>
                    {diplomacyData?.availableVillages.map((village) => (
                      <SelectItem key={village.id} value={village.id}>
                        <div className="flex items-center space-x-2">
                          <span>{village.simbolo}</span>
                          <span>{village.nome}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Relation Type
                </label>
                <Select value={selectedRelation} onValueChange={setSelectedRelation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select relation type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="alliance">
                      <div className="flex items-center space-x-2">
                        <Handshake className="w-4 h-4 text-green-600" />
                        <span>Alliance</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="trade">
                      <div className="flex items-center space-x-2">
                        <Heart className="w-4 h-4 text-blue-600" />
                        <span>Trade Agreement</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="neutral">
                      <div className="flex items-center space-x-2">
                        <Shield className="w-4 h-4 text-gray-600" />
                        <span>Non-Aggression Pact</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="war">
                      <div className="flex items-center space-x-2">
                        <Swords className="w-4 h-4 text-red-600" />
                        <span>Declaration of War</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-end">
                <Button
                  onClick={() => handleDiplomacyAction('propose')}
                  disabled={actionLoading === 'propose' || !selectedVillage || !selectedRelation}
                  className="w-full"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {actionLoading === 'propose' ? 'Establishing...' : 'Establish Relation'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Diplomatic Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Diplomatic Status</CardTitle>
          <CardDescription>
            Current diplomatic standing and available actions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <Handshake className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-green-600">
                {diplomacyData?.relations.filter(r => r.tipo_relacao === 'alliance').length || 0}
              </div>
              <div className="text-sm text-green-700">Alliances</div>
            </div>
            
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Heart className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-blue-600">
                {diplomacyData?.relations.filter(r => r.tipo_relacao === 'trade').length || 0}
              </div>
              <div className="text-sm text-blue-700">Trade Agreements</div>
            </div>
            
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <Shield className="w-8 h-8 text-gray-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-600">
                {diplomacyData?.relations.filter(r => r.tipo_relacao === 'neutral').length || 0}
              </div>
              <div className="text-sm text-gray-700">Neutral Relations</div>
            </div>
            
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <Swords className="w-8 h-8 text-red-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-red-600">
                {diplomacyData?.relations.filter(r => r.tipo_relacao === 'war').length || 0}
              </div>
              <div className="text-sm text-red-700">Wars</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}