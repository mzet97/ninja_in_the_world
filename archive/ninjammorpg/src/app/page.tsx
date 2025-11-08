'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Sword, Shield, Heart, Zap, Users, Trophy, MapPin, Clock, Star, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'

export default function HomePage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  const handleStartAdventure = () => {
    if (user) {
      router.push('/dashboard')
    } else {
      router.push('/register')
    }
  }

  const handleEnterGame = () => {
    if (user) {
      router.push('/dashboard')
    } else {
      router.push('/login')
    }
  }

  const features = [
    {
      icon: <Users className="w-8 h-8 text-purple-400" />,
      title: 'Sistema Diplomático',
      description: 'Alie-se a outros vilarejos ou trame contra eles. Suas ações moldam o equilíbrio de poder.'
    },
    {
      icon: <Sword className="w-8 h-8 text-red-400" />,
      title: 'Combate Estratégico',
      description: 'Sistema de batalha baseado em turnos com técnicas ninjas únicas e transformações espirituais.'
    },
    {
      icon: <Trophy className="w-8 h-8 text-yellow-400" />,
      title: 'Torneios Épicos',
      description: 'Compita nos Grandes Torneios Ninja e prove ser o mais forte de todos os vilarejos.'
    },
    {
      icon: <Star className="w-8 h-8 text-blue-400" />,
      title: 'Transformações Espirituais',
      description: 'Desperte poderes antigos e transforme-se em formas espirituais devastadoras.'
    },
    {
      icon: <MapPin className="w-8 h-8 text-green-400" />,
      title: 'Missões Interativas',
      description: 'Embarque em missões com narrativas ramificadas que respondem às suas escolhas.'
    },
    {
      icon: <Clock className="w-8 h-8 text-orange-400" />,
      title: 'Eventos Globais',
      description: 'Participe de eventos mundiais que afetam todos os jogadores simultaneamente.'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10 container mx-auto px-4 py-20">
          <div className="text-center max-w-4xl mx-auto">
            <div className="flex items-center justify-center gap-4 mb-8">
              <Sword className="w-12 h-12 text-purple-400" />
              <h1 className="text-6xl font-bold text-white mb-2">
                Ninja MMORPG
              </h1>
              <Shield className="w-12 h-12 text-purple-400" />
            </div>
            
            <p className="text-xl text-gray-300 mb-4">
              Domínios em Guerra
            </p>
            
            <p className="text-lg text-gray-400 mb-12 max-w-2xl mx-auto">
              Entre em um mundo de ninjas onde vilarejos disputam poder, alianças são forjadas e quebradas, 
              e apenas os mais fortes sobrevivem aos campos de batalha épicos.
            </p>
            
            <div className="flex gap-4 justify-center">
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3"
                onClick={handleStartAdventure}
              >
                Começar Aventura
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              
              <Button 
                size="lg" 
                variant="outline" 
                className="border-purple-600 text-purple-400 hover:bg-purple-600 hover:text-white px-8 py-3"
                onClick={handleEnterGame}
              >
                Entrar no Jogo
              </Button>
            </div>
          </div>
        </div>
        
        {/* Background Elements */}
        <div className="absolute top-20 left-10 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-40 h-40 bg-pink-500/20 rounded-full blur-3xl" />
      </section>

      {/* Features Section */}
      <section className="py-20 bg-slate-900/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Características Épicas
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Uma experiência única que combina estratégia, diplomacia e combate em um mundo persistente
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-slate-800/50 border-slate-700 backdrop-blur-sm hover:bg-slate-800/70 transition-colors">
                <CardHeader>
                  <div className="mb-4">{feature.icon}</div>
                  <CardTitle className="text-white text-xl">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-400 text-base leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-purple-900/50 to-pink-900/50">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Pronto para Começar?
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Junte-se a milhares de ninjas em batalhas épicas. Crie seu personagem, escolha seu vilarejo 
            e escreva sua lenda nos domínios em guerra.
          </p>
          
          <div className="flex gap-4 justify-center">
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3"
              onClick={handleStartAdventure}
            >
              Criar Personagem
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            
            <Button 
              size="lg" 
              variant="outline" 
              className="border-white text-white hover:bg-white hover:text-purple-900 px-8 py-3"
              onClick={() => router.push('/about')}
            >
              Saber Mais
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 py-12 border-t border-slate-800">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sword className="w-6 h-6 text-purple-400" />
            <span className="text-white font-bold text-lg">Ninja MMORPG</span>
            <Shield className="w-6 h-6 text-purple-400" />
          </div>
          <p className="text-gray-400">
            © 2024 Ninja MMORPG. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  )
}
