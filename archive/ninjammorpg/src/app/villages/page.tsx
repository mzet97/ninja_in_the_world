'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Mountain, Users, Shield, Heart, Swords, Handshake, Crown } from 'lucide-react'
import { toast } from 'sonner'

interface Village {
  id: string
  nome: string
  descricao: string
  simbolo: string
  nivel_requisito: number
  lider: {
    nome: string
    nivel: number
  } | null
  diplomacia_vilarejo_vilarejo_lider_idTovilarejos: Array<{
    tipo_relacao: 'alliance' | 'war' | 'neutral' | 'trade'
    vilarejo_alvo: {
      nome: string
    }
  }>
}

interface VillagesResponse {
  villages: Village[]
  userVillage: Village | null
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

export default function VillagesPage() {
  const router = useRouter()
  const [villagesData, setVillagesData] = useState<VillagesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    fetchVillages()
  }, [])

  const fetchVillages = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/villages', { cache: 'no-store' })
      if (response.status === 401) {
        router.push('/login')
        return
      }
      if (!response.ok) throw new Error('Failed to fetch villages')
      const data = await response.json()
      setVillagesData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load villages')
    } finally {
      setLoading(false)
    }
  }

  const handleVillageAction = async (villageId: string, action: 'join' | 'leave') => {
    try {
      setActionLoading(`${action}-${villageId}`)

      const requestId = crypto.randomUUID()
      const idempotencyKey = `${action}:${villageId}`

      const response = await fetch('/api/villages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-Id': requestId,
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({ villageId, action })
      })

      if (response.status === 401) {
        router.push('/login')
        return
      }

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to perform action')
      }

      const result = await response.json()

      // Refresh villages data
      await fetchVillages()

      setError(null)
      toast.success(result.message || 'Action completed')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
      toast.error(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Villages</CardTitle>
            <CardDescription>Loading village information...</CardDescription>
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

  if (error && !villagesData) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold">Great Ninja Villages</CardTitle>
              <CardDescription>
                Explore the great villages and choose your allegiance
              </CardDescription>
            </div>
            <Mountain className="h-8 w-8 text-gray-400" />
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {villagesData?.userVillage && (
            <Alert className="mb-6 bg-blue-50 border-blue-200">
              <Crown className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                You are currently a member of <strong>{villagesData.userVillage.nome}</strong>
              </AlertDescription>
            </Alert>
          )}

          <ScrollArea className="h-[600px]">
            <div className="space-y-4">
              {villagesData?.villages.map((village) => {
                const isUserVillage = villagesData.userVillage?.id === village.id
                const canJoin = !villagesData.userVillage && village.nivel_requisito <= 1

                return (
                  <Card key={village.id} className={`${isUserVillage ? 'border-blue-200 bg-blue-50' : ''}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="text-2xl">{village.simbolo}</div>
                          <div>
                            <CardTitle className="text-lg">{village.nome}</CardTitle>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline">
                                <Users className="w-3 h-3 mr-1" />
                                Level {village.nivel_requisito}
                              </Badge>
                              {isUserVillage && (
                                <Badge className="bg-blue-600 text-white">
                                  <Crown className="w-3 h-3 mr-1" />
                                  Your Village
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          {village.lider && (
                            <div className="text-sm text-gray-500">
                              <div className="font-medium">Leader</div>
                              <div>{village.lider.nome} (Lvl {village.lider.nivel})</div>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 mb-4">{village.descricao}</p>

                      {village.diplomacia_vilarejo_vilarejo_lider_idTovilarejos.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Diplomatic Relations</h4>
                          <div className="flex flex-wrap gap-2">
                            {village.diplomacia_vilarejo_vilarejo_lider_idTovilarejos.map((relation, index) => {
                              const Icon = relationIcons[relation.tipo_relacao]
                              return (
                                <Badge key={index} className={relationColors[relation.tipo_relacao]}>
                                  <Icon className="w-3 h-3 mr-1" />
                                  {relation.tipo_relacao} with {relation.vilarejo_alvo.nome}
                                </Badge>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-500">
                          Requirements: Level {village.nivel_requisito}
                        </div>
                        <div className="space-x-2">
                          {isUserVillage ? (
                            <Button
                              onClick={() => handleVillageAction(village.id, 'leave')}
                              disabled={actionLoading === `leave-${village.id}`}
                              variant="outline"
                              size="sm"
                            >
                              {actionLoading === `leave-${village.id}` ? 'Leaving...' : 'Leave Village'}
                            </Button>
                          ) : canJoin ? (
                            <Button
                              onClick={() => handleVillageAction(village.id, 'join')}
                              disabled={actionLoading === `join-${village.id}`}
                              size="sm"
                            >
                              {actionLoading === `join-${village.id}` ? 'Joining...' : 'Join Village'}
                            </Button>
                          ) : (
                            <Badge variant="secondary">
                              <Shield className="w-3 h-3 mr-1" />
                              {villagesData.userVillage ? 'In Another Village' : 'Requirements Not Met'}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}