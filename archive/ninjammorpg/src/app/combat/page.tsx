'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Sword, Zap, Shield, Heart, Coins, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'

interface CombatLog {
  id: string
  message: string
  type: 'attack' | 'defense' | 'system'
}

interface CombatState {
  isActive: boolean
  attacker: {
    id: string
    name: string
    health: number
    maxHealth: number
    chakra: number
    maxChakra: number
  } | null
  defender: {
    id: string
    name: string
    health: number
    maxHealth: number
    chakra: number
    maxChakra: number
  } | null
  combatLog: CombatLog[]
  experienceGained: number
  coinsGained: number
}

const mockEnemies = [
  { id: '1', name: 'Shadow Ninja', level: 5, health: 100, maxHealth: 100, chakra: 50, maxChakra: 50 },
  { id: '2', name: 'Rogue Samurai', level: 8, health: 150, maxHealth: 150, chakra: 75, maxChakra: 75 },
  { id: '3', name: 'Wild Beast', level: 3, health: 80, maxHealth: 80, chakra: 30, maxChakra: 30 },
]

export default function CombatPage() {
  const router = useRouter()
  const { user, character } = useAuthStore()
  const [selectedEnemy, setSelectedEnemy] = useState<typeof mockEnemies[0] | null>(null)
  const [combatState, setCombatState] = useState<CombatState>({
    isActive: false,
    isAttacking: false,
    attacker: null,
    defender: null,
    combatLog: [],
    experienceGained: 0,
    coinsGained: 0
  })
  const [isLoading, setIsLoading] = useState(false)
  const [availableJutsu, setAvailableJutsu] = useState<string[]>([])

  const fetchJutsu = async () => {
    try {
      const response = await fetch('/api/jutsu')
      if (response.ok) {
        const data = await response.json()
        setAvailableJutsu(data.characterTechniques || [])
      }
    } catch (error) {
      console.error('Failed to fetch jutsu:', error)
    }
  }

  useEffect(() => {
    if (!user || !character) {
      router.push('/login')
      return
    }

    // Set up initial combat state with current character
    setCombatState(prev => ({
      ...prev,
      attacker: {
        id: character.id,
        name: character.nome,
        health: character.vida_atual,
        maxHealth: character.vida_maxima,
        chakra: character.chakra_atual,
        maxChakra: character.chakra_maximo
      }
    }))
    fetchJutsu()
  }, [user, character, router])

  const startCombat = (enemy: typeof mockEnemies[0]) => {
    setSelectedEnemy(enemy)
    setCombatState(prev => ({
      ...prev,
      isActive: true,
      defender: {
        id: enemy.id,
        name: enemy.name,
        health: enemy.health,
        maxHealth: enemy.maxHealth,
        chakra: enemy.chakra,
        maxChakra: enemy.maxChakra
      },
      combatLog: [
        {
          id: Date.now().toString(),
          message: `Combat begins between ${character?.nome} and ${enemy.name}!`,
          type: 'system'
        }
      ]
    }))
  }

  const performAttack = async (attackType: 'physical' | 'ninjutsu' | 'taijutsu' | 'genjutsu', jutsuName?: string) => {
    if (!selectedEnemy || !character) return

    setIsLoading(true)
    try {
      // Check if this is a tournament match
      const urlParams = new URLSearchParams(window.location.search)
      const tournamentMatchId = urlParams.get('tournament_match')

      const response = await fetch('/api/combat/attack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetId: selectedEnemy.id,
          attackType,
          jutsuName,
          tournamentMatchId
        })
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Attack failed')
        return
      }

      // Update combat state with results
      setCombatState(prev => ({
        ...prev,
        attacker: result.attacker,
        defender: result.defender,
        combatLog: [
          ...prev.combatLog,
          ...result.combatLog.map((msg: string) => ({
            id: Date.now().toString() + Math.random(),
            message: msg,
            type: msg.includes('defeated') ? 'system' : 'attack'
          }))
        ],
        experienceGained: result.experienceGained,
        coinsGained: result.coinsGained
      }))

      // Check if combat ended
      if (result.defender.health <= 0) {
        setCombatState(prev => ({ ...prev, isActive: false }))
        toast.success(`Victory! You gained ${result.experienceGained} XP and ${result.coinsGained} coins!`)
      }

    } catch (error) {
      console.error('Combat error:', error)
      toast.error('Failed to perform attack')
    } finally {
      setIsLoading(false)
    }
  }

  const endCombat = () => {
    setCombatState({
      isActive: false,
      attacker: null,
      defender: null,
      combatLog: [],
      experienceGained: 0,
      coinsGained: 0
    })
    setSelectedEnemy(null)
  }

  if (!user || !character) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-purple-900 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Combat Arena</h1>
          <p className="text-gray-300">Test your skills in battle</p>
        </div>

        {!combatState.isActive ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="md:col-span-2 lg:col-span-3">
              <Card className="bg-gray-800 border-purple-500">
                <CardHeader>
                  <CardTitle className="text-white">Choose Your Opponent</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {mockEnemies.map((enemy) => (
                      <Card key={enemy.id} className="bg-gray-700 border-purple-400">
                        <CardHeader>
                          <CardTitle className="text-white text-lg">{enemy.name}</CardTitle>
                          <p className="text-gray-300 text-sm">Level {enemy.level}</p>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2 mb-4">
                            <div className="flex justify-between text-sm text-gray-300">
                              <span>Health</span>
                              <span>{enemy.health}/{enemy.maxHealth}</span>
                            </div>
                            <Progress value={(enemy.health / enemy.maxHealth) * 100} className="h-2" />
                            <div className="flex justify-between text-sm text-gray-300">
                              <span>Chakra</span>
                              <span>{enemy.chakra}/{enemy.maxChakra}</span>
                            </div>
                            <Progress value={(enemy.chakra / enemy.maxChakra) * 100} className="h-2" />
                          </div>
                          <Button
                            onClick={() => startCombat(enemy)}
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                          >
                            <Sword className="w-4 h-4 mr-2" />
                            Challenge
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Combat Status */}
            <div className="lg:col-span-2">
              <Card className="bg-gray-800 border-purple-500">
                <CardHeader>
                  <CardTitle className="text-white">Combat in Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Combatants */}
                  <div className="grid gap-6 md:grid-cols-2 mb-6">
                    {/* Attacker (Player) */}
                    <div className="text-center">
                      <h3 className="text-white text-lg font-semibold mb-2">{character.nome}</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm text-gray-300">
                          <span className="flex items-center gap-1">
                            <Heart className="w-4 h-4 text-red-400" />
                            Health
                          </span>
                          <span>{combatState.attacker?.health}/{combatState.attacker?.maxHealth}</span>
                        </div>
                        <Progress 
                          value={combatState.attacker ? (combatState.attacker.health / combatState.attacker.maxHealth) * 100 : 0} 
                          className="h-2" 
                        />
                        <div className="flex justify-between text-sm text-gray-300">
                          <span className="flex items-center gap-1">
                            <Zap className="w-4 h-4 text-blue-400" />
                            Chakra
                          </span>
                          <span>{combatState.attacker?.chakra}/{combatState.attacker?.maxChakra}</span>
                        </div>
                        <Progress 
                          value={combatState.attacker ? (combatState.attacker.chakra / combatState.attacker.maxChakra) * 100 : 0} 
                          className="h-2" 
                        />
                      </div>
                    </div>

                    {/* Defender (Enemy) */}
                    <div className="text-center">
                      <h3 className="text-white text-lg font-semibold mb-2">{selectedEnemy?.name}</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm text-gray-300">
                          <span className="flex items-center gap-1">
                            <Heart className="w-4 h-4 text-red-400" />
                            Health
                          </span>
                          <span>{combatState.defender?.health}/{combatState.defender?.maxHealth}</span>
                        </div>
                        <Progress 
                          value={combatState.defender ? (combatState.defender.health / combatState.defender.maxHealth) * 100 : 0} 
                          className="h-2" 
                        />
                        <div className="flex justify-between text-sm text-gray-300">
                          <span className="flex items-center gap-1">
                            <Zap className="w-4 h-4 text-blue-400" />
                            Chakra
                          </span>
                          <span>{combatState.defender?.chakra}/{combatState.defender?.maxChakra}</span>
                        </div>
                        <Progress 
                          value={combatState.defender ? (combatState.defender.chakra / combatState.defender.maxChakra) * 100 : 0} 
                          className="h-2" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Attack Buttons */}
                  <div className="space-y-4 mb-6">
                    {/* Basic Attacks */}
                    <div>
                      <h4 className="text-sm font-medium text-gray-400 mb-2">Basic Attacks</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          onClick={() => performAttack('physical')}
                          disabled={isLoading || combatState.attacker?.chakra < 5}
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
                          <Sword className="w-4 h-4 mr-2" />
                          Physical
                        </Button>
                        <Button
                          onClick={() => performAttack('ninjutsu')}
                          disabled={isLoading || combatState.attacker?.chakra < 15}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <Zap className="w-4 h-4 mr-2" />
                          Ninjutsu
                        </Button>
                        <Button
                          onClick={() => performAttack('taijutsu')}
                          disabled={isLoading || combatState.attacker?.chakra < 8}
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          <Sword className="w-4 h-4 mr-2" />
                          Taijutsu
                        </Button>
                        <Button
                          onClick={() => performAttack('genjutsu')}
                          disabled={isLoading || combatState.attacker?.chakra < 20}
                          className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          Genjutsu
                        </Button>
                      </div>
                    </div>

                    {/* Jutsu Attacks */}
                    {availableJutsu.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-400 mb-2">Learned Jutsu</h4>
                        <div className="grid grid-cols-1 gap-2">
                          {availableJutsu.map((jutsuName, index) => (
                            <Button
                              key={index}
                              onClick={() => performAttack('ninjutsu', jutsuName)}
                              disabled={isLoading || combatState.attacker?.chakra < 15}
                              className="bg-orange-600 hover:bg-orange-700 text-left justify-start text-white"
                              size="sm"
                            >
                              🔥 {jutsuName}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* End Combat */}
                  <Button
                    onClick={endCombat}
                    variant="outline"
                    className="w-full border-gray-600 text-gray-300 hover:text-white hover:border-white"
                  >
                    End Combat
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Combat Log */}
            <div>
              <Card className="bg-gray-800 border-purple-500">
                <CardHeader>
                  <CardTitle className="text-white">Combat Log</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {combatState.combatLog.map((log) => (
                      <div
                        key={log.id}
                        className={`text-sm p-2 rounded ${
                          log.type === 'system' 
                            ? 'bg-purple-900 text-purple-200' 
                            : log.type === 'attack'
                            ? 'bg-red-900 text-red-200'
                            : 'bg-blue-900 text-blue-200'
                        }`}
                      >
                        {log.message}
                      </div>
                    ))}
                  </div>

                  {/* Rewards */}
                  {combatState.experienceGained > 0 && (
                    <div className="mt-4 p-3 bg-green-900 rounded">
                      <div className="flex items-center gap-2 text-green-200 mb-2">
                        <TrendingUp className="w-4 h-4" />
                        <span className="font-semibold">Victory Rewards</span>
                      </div>
                      <div className="text-sm text-green-300">
                        <div className="flex justify-between">
                          <span>Experience:</span>
                          <span>+{combatState.experienceGained}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Coins:</span>
                          <span>+{combatState.coinsGained}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}