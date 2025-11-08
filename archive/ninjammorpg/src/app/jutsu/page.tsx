'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Flame, Wind, Droplets, Mountain, Zap, Eye, Swords, Sparkles } from 'lucide-react'

interface Jutsu {
  id: string
  nome: string
  descricao: string
  tipo: 'ninjutsu' | 'taijutsu' | 'genjutsu'
  elemento: {
    id: string
    nome: string
    cor: string
  } | null
  nivel_requisito: number
  dano_base: number
  custo_chakra: number
}

interface JutsuResponse {
  jutsu: Jutsu[]
  characterTechniques: string[]
}

const elementIcons = {
  'Fogo': Flame,
  'Vento': Wind,
  'Água': Droplets,
  'Terra': Mountain,
  'Raio': Zap,
  'Sem Elemento': Sparkles
}

const elementColors = {
  'Fogo': 'text-red-500',
  'Vento': 'text-green-500',
  'Água': 'text-blue-500',
  'Terra': 'text-yellow-600',
  'Raio': 'text-purple-500',
  'Sem Elemento': 'text-gray-500'
}

export default function JutsuPage() {
  const router = useRouter()
  const [jutsuData, setJutsuData] = useState<JutsuResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    fetchJutsu()
  }, [])

  const fetchJutsu = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/jutsu')
      if (!response.ok) throw new Error('Failed to fetch jutsu')
      
      const data = await response.json()
      setJutsuData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load jutsu')
    } finally {
      setLoading(false)
    }
  }

  const handleJutsuAction = async (jutsuId: string, action: 'learn' | 'forget') => {
    try {
      setActionLoading(`${action}-${jutsuId}`)
      
      const response = await fetch('/api/jutsu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jutsuId, action })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to perform action')
      }

      const result = await response.json()
      
      // Update local state
      if (jutsuData) {
        setJutsuData({
          ...jutsuData,
          characterTechniques: result.techniques
        })
      }

      // Show success message
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setActionLoading(null)
    }
  }

  const getJutsuIcon = (tipo: string, elemento: string | null) => {
    if (tipo === 'taijutsu') return Swords
    if (tipo === 'genjutsu') return Eye
    if (elemento) {
      return elementIcons[elemento as keyof typeof elementIcons] || Sparkles
    }
    return Sparkles
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Jutsu Library</CardTitle>
            <CardDescription>Loading available techniques...</CardDescription>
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

  if (error && !jutsuData) {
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
          <CardTitle className="text-3xl font-bold">Jutsu Library</CardTitle>
          <CardDescription>
            Learn powerful techniques to enhance your combat abilities
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <ScrollArea className="h-[600px]">
            <div className="space-y-4">
              {jutsuData?.jutsu.map((jutsu) => {
                const Icon = getJutsuIcon(jutsu.tipo, jutsu.elemento?.nome || null)
                const isLearned = jutsuData.characterTechniques.includes(jutsu.nome)
                const canLearn = !isLearned

                return (
                  <Card key={jutsu.id} className={`${isLearned ? 'border-green-200 bg-green-50' : ''}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Icon className={`h-6 w-6 ${jutsu.elemento ? elementColors[jutsu.elemento.nome as keyof typeof elementColors] : 'text-gray-500'}`} />
                          <div>
                            <CardTitle className="text-lg">{jutsu.nome}</CardTitle>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline">{jutsu.tipo}</Badge>
                              {jutsu.elemento && (
                                <Badge style={{ backgroundColor: jutsu.elemento.cor }}>
                                  {jutsu.elemento.nome}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-500">Level {jutsu.nivel_requisito}</div>
                          <div className="text-sm text-blue-600">Chakra: {jutsu.custo_chakra}</div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 mb-4">{jutsu.descricao}</p>
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-500">
                          Base Damage: <span className="font-semibold">{jutsu.dano_base}</span>
                        </div>
                        <Button
                          onClick={() => handleJutsuAction(jutsu.id, isLearned ? 'forget' : 'learn')}
                          disabled={actionLoading === `${isLearned ? 'forget' : 'learn'}-${jutsu.id}`}
                          variant={isLearned ? 'outline' : 'default'}
                          size="sm"
                        >
                          {actionLoading === `${isLearned ? 'forget' : 'learn'}-${jutsu.id}` ? (
                            'Processing...'
                          ) : (
                            isLearned ? 'Forget' : 'Learn'
                          )}
                        </Button>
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