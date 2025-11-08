'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Sword, Shield, Eye, EyeOff, Loader2, User, Mail, Lock } from 'lucide-react'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { registerSchema, type RegisterFormData } from '@/lib/validations/auth'

// Tipo local para vilarejos retornados pela API pública
type Village = {
  id: string
  nome: string
  descricao: string | null
  elemento: 'fogo' | 'agua' | 'terra' | 'ar' | 'raio'
}

export default function RegisterPage() {
  const router = useRouter()
  const { login } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [villages, setVillages] = useState<Village[]>([])
  const [villagesLoading, setVillagesLoading] = useState(true)

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: 'onChange'
  })

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        setVillagesLoading(true)
        const res = await fetch('/api/public/villages')
        if (!res.ok) throw new Error('Falha ao carregar vilarejos')
        const data: Village[] = await res.json()
        if (active) setVillages(data)
      } catch (e) {
        console.error('Erro ao buscar vilarejos:', e)
        // Mantém lista vazia; select mostrará opção padrão
      } finally {
        if (active) setVillagesLoading(false)
      }
    })()
    return () => { active = false }
  }, [])

  const onSubmit = async (values: RegisterFormData) => {
    setIsLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      })
      const requestId = res.headers.get('x-request-id') || undefined
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        const fieldErrors = data?.errors
        const message = data?.title || data?.detail || 'Falha no cadastro'
        if (fieldErrors && typeof fieldErrors === 'object') {
          Object.entries(fieldErrors).forEach(([_, msg]) => {
            toast.error(`${String(msg)}${requestId ? ` (ID: ${requestId})` : ''}`)
          })
        } else {
          toast.error(`${message}${requestId ? ` (ID: ${requestId})` : ''}`)
        }
        setError(message)
        return
      }

      if (data?.user && data?.character) {
        login(data.user, data.character)
      }
      toast.success(`Conta criada!${requestId ? ` (ID: ${requestId})` : ''}`)
      router.push('/dashboard')
    } catch (err) {
      console.error('Erro no cadastro:', err)
      toast.error('Erro interno no cadastro')
      setError('Erro interno no cadastro')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sword className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Ninja MMORPG</h1>
            <Shield className="w-8 h-8 text-purple-400" />
          </div>
          <p className="text-gray-300">Crie sua lenda ninja</p>
        </div>

        {/* Register Card */}
        <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white text-2xl">Criar Conta</CardTitle>
            <CardDescription className="text-gray-400">
              Comece sua jornada nos domínios em guerra
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {error && (
                <Alert variant="destructive" className="bg-red-900/20 border-red-800">
                  <AlertDescription className="text-red-400">{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="nome" className="text-white">Seu Nome</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="nome"
                    type="text"
                    placeholder="Seu nome real"
                    {...register('nome')}
                    className="bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-purple-500 focus:ring-purple-500 pl-10"
                    disabled={isLoading}
                  />
                </div>
                {errors.nome && (
                  <p className="text-red-400 text-sm">{errors.nome.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    {...register('email')}
                    className="bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-purple-500 focus:ring-purple-500 pl-10"
                    disabled={isLoading}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-400 text-sm">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Mínimo 8 caracteres"
                    {...register('password')}
                    minLength={8}
                    className="bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-purple-500 focus:ring-purple-500 pl-10 pr-10"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-400 text-sm">{errors.password.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="characterName" className="text-white">Nome do Personagem</Label>
                <Input
                  id="characterName"
                  type="text"
                  placeholder="Nome do seu ninja"
                  {...register('characterName')}
                  className="bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-purple-500 focus:ring-purple-500"
                  disabled={isLoading}
                />
                {errors.characterName && (
                  <p className="text-red-400 text-sm">{errors.characterName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="vilarejo" className="text-white">Vilarejo</Label>
                <select
                  id="vilarejo"
                  {...register('vilarejo')}
                  className="w-full h-10 rounded-md border border-slate-600 bg-slate-700 text-white placeholder-gray-400 focus:border-purple-500 focus:ring-purple-500 px-3"
                  disabled={isLoading || villagesLoading}
                >
                  <option value="">{villagesLoading ? 'Carregando vilarejos...' : 'Selecione um vilarejo'}</option>
                  {villages.map(v => (
                    <option key={v.id} value={v.elemento}>{v.nome}</option>
                  ))}
                </select>
                {errors.vilarejo && (
                  <p className="text-red-400 text-sm">{errors.vilarejo.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  'Criar Conta'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-400">
                Já tem uma conta?{' '}
                <Link href="/login" className="text-purple-400 hover:text-purple-300 font-medium">
                  Entrar
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}