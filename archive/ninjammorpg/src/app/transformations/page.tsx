'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Flame, Zap, Mountain, Wind, Droplets, Sparkles, Eye, RefreshCw, Power } from 'lucide-react'

interface Transformation {
  id: string
  nome: string
  descricao: string
  tipo: 'elemental' | 'spiritual' | 'demonic' | 'divine'
  nivel_requerido: number
  bonus_atributos: any
  duracao_turnos: number
  efeitos: string[]
}

interface TransformationResponse {
  character: {
    id: string
    nome: string
    nivel: number
    transformacao_atual: string | null
  }
  transformations: Transformation[]
  unlockedTransformations: string[]
  currentTransformation: string | null
}

export default function TransformationsPage() {
  const [data, setData] = useState<TransformationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    fetchTransformations()
  }, [])

  const fetchTransformations = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/transformations')
      if (!response.ok) throw new Error('Failed to fetch transformations')
      
      const data = await response.json()
      setData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transformations')
    } finally {
      setLoading(false)
    }
  }

  const handleTransformationAction = async (transformationId: string, action: 'activate' | 'deactivate') => {
    try {
      setActionLoading(`${action}-${transformationId}`)
      
      const response = await fetch('/api/transformations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transformationId, action })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Action failed')
      }

      const result = await response.json()
      
      // Refresh transformations
      await fetchTransformations()
      
      setError(null)
      alert(result.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setActionLoading(null)
    }
  }

  const getTransformationIcon = (tipo: string) => {
    const icons = {
      elemental: Flame,
      spiritual: Sparkles,
      demonic: Eye,
      divine: Zap
    }
    return icons[tipo as keyof typeof icons] || Flame
  }

  const getTransformationColor = (tipo: string) => {
    const colors = {
      elemental: 'text-orange-600 bg-orange-100',
      spiritual: 'text-purple-600 bg-purple-100',
      demonic: 'text-red-600 bg-red-100',
      divine: 'text-yellow-600 bg-yellow-100'
    }
    return colors[tipo as keyof typeof colors] || 'text-gray-600 bg-gray-100'
  }

  const getElementIcon = (element: string) => {
    const elements = {
      fire: Flame,
      lightning: Zap,
      earth: Mountain,
      wind: Wind,
      water: Droplets
    }
    return elements[element as keyof typeof elements] || Flame
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Spiritual Transformations</CardTitle>
            <CardDescription>Loading transformations...</CardDescription>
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

  if (error || !data) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Alert variant="destructive">
          <AlertDescription>{error || 'Failed to load transformations'}</AlertDescription>
        </Alert>
      </div>
    )
  }

  const unlockedTransformations = data.transformations.filter(t => 
    data.unlockedTransformations.includes(t.id)
  )

  const lockedTransformations = data.transformations.filter(t => 
    !data.unlockedTransformations.includes(t.id)
  )

  return (
    <div className="container mx-auto p-6 max-w-6xl space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold">Spiritual Transformations</CardTitle>
              <CardDescription>
                Unlock and activate powerful transformations to enhance your abilities
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={fetchTransformations}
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

          {/* Current Status */}
          {data.currentTransformation && (
            <Card className="mb-6 bg-gradient-to-r from-purple-100 to-blue-100">
              <CardHeader>
                <CardTitle className="text-lg">Active Transformation</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-lg">
                      {data.transformations.find(t => t.id === data.currentTransformation)?.nome}
                    </div>
                    <div className="text-sm text-gray-600">
                      {data.transformations.find(t => t.id === data.currentTransformation)?.descricao}
                    </div>
                  </div>
                  <Button
                    onClick={() => handleTransformationAction(data.currentTransformation!, 'deactivate')}
                    disabled={actionLoading === `deactivate-${data.currentTransformation}`}
                    variant="destructive"
                  >
                    <Power className="w-4 h-4 mr-2" />
                    Deactivate
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Unlocked Transformations */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-4">Unlocked Transformations</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {unlockedTransformations.length === 0 ? (
                <div className="col-span-full text-center py-8">
                  <Sparkles className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No transformations unlocked yet</p>
                  <p className="text-sm text-gray-400">Level up to unlock new transformations</p>
                </div>
              ) : (
                unlockedTransformations.map((transformation) => {
                  const Icon = getTransformationIcon(transformation.tipo)
                  const isActive = data.currentTransformation === transformation.id
                  
                  return (
                    <Card key={transformation.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="text-2xl">
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('fire') && <Flame />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('lightning') && <Zap />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('earth') && <Mountain />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('wind') && <Wind />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('water') && <Droplets />}
                              {transformation.tipo !== 'elemental' && <Icon />}
                            </div>
                            <div>
                              <CardTitle className="text-lg">{transformation.nome}</CardTitle>
                              <CardDescription>{transformation.descricao}</CardDescription>
                            </div>
                          </div>
                          <Badge className={getTransformationColor(transformation.tipo)}>
                            <Icon className="w-3 h-3 mr-1" />
                            {transformation.tipo.charAt(0).toUpperCase() + transformation.tipo.slice(1)}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 mb-4">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Required Level:</span>
                            <span className="text-sm font-medium">{transformation.nivel_requerido}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Duration:</span>
                            <span className="text-sm font-medium">{transformation.duracao_turnos} turns</span>
                          </div>
                          {transformation.efeitos && transformation.efeitos.length > 0 && (
                            <div>
                              <span className="text-sm text-gray-600">Effects:</span>
                              <ul className="text-sm mt-1">
                                {transformation.efeitos.map((efeito, index) => (
                                  <li key={index} className="text-green-600">• {efeito}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex justify-center">
                          {isActive ? (
                            <Button
                              onClick={() => handleTransformationAction(transformation.id, 'deactivate')}
                              disabled={actionLoading === `deactivate-${transformation.id}`}
                              variant="destructive"
                              size="sm"
                            >
                              <Power className="w-4 h-4 mr-2" />
                              Deactivate
                            </Button>
                          ) : (
                            <Button
                              onClick={() => handleTransformationAction(transformation.id, 'activate')}
                              disabled={actionLoading === `activate-${transformation.id}`}
                              size="sm"
                            >
                              <Zap className="w-4 h-4 mr-2" />
                              Activate
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </div>

          {/* Locked Transformations */}
          {lockedTransformations.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Locked Transformations</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 opacity-60">
                {lockedTransformations.map((transformation) => {
                  const Icon = getTransformationIcon(transformation.tipo)
                  
                  return (
                    <Card key={transformation.id} className="border-dashed">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="text-2xl">
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('fire') && <Flame />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('lightning') && <Zap />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('earth') && <Mountain />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('wind') && <Wind />}
                              {transformation.tipo === 'elemental' && transformation.nome.toLowerCase().includes('water') && <Droplets />}
                              {transformation.tipo !== 'elemental' && <Icon />}
                            </div>
                            <div>
                              <CardTitle className="text-lg">{transformation.nome}</CardTitle>
                              <CardDescription>{transformation.descricao}</CardDescription>
                            </div>
                          </div>
                          <Badge className={getTransformationColor(transformation.tipo)}>
                            <Icon className="w-3 h-3 mr-1" />
                            {transformation.tipo.charAt(0).toUpperCase() + transformation.tipo.slice(1)}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Required Level:</span>
                            <span className="text-sm font-medium text-red-600">{transformation.nivel_requerido}</span>
                          </div>
                          <div className="text-center text-sm text-gray-500 mt-4">
                            🔒 Unlock at level {transformation.nivel_requerido}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}