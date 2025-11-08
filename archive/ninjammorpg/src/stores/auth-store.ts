import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: string
  email: string
  nome: string
  nivel: number
  experiencia: number
  moedas: {
    ouro: number
    prata: number
    bronze: number
  }
  avatar_url?: string
  created_at: string
  updated_at: string
}

interface Character {
  id: string
  usuario_id: string
  nome: string
  nivel: number
  experiencia: number
  saude_atual: number
  saude_maxima: number
  chakra_atual: number
  chakra_maximo: number
  atributos: {
    forca: number
    agilidade: number
    inteligencia: number
    vitalidade: number
    chakra: number
  }
  vilarejo: 'fogo' | 'agua' | 'terra' | 'ar' | 'raio'
  titulo?: string
  transformacao_ativa?: string
  created_at: string
  updated_at: string
}

interface AuthState {
  user: User | null
  character: Character | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (user: User, character: Character) => void
  logout: () => void
  updateUser: (user: Partial<User>) => void
  updateCharacter: (character: Partial<Character>) => void
  setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      character: null,
      isAuthenticated: false,
      isLoading: false,
      
      login: (user, character) => set({
        user,
        character,
        isAuthenticated: true,
        isLoading: false
      }),
      
      logout: () => set({
        user: null,
        character: null,
        isAuthenticated: false,
        isLoading: false
      }),
      
      updateUser: (userUpdate) => set((state) => ({
        user: state.user ? { ...state.user, ...userUpdate } : null
      })),
      
      updateCharacter: (characterUpdate) => set((state) => ({
        character: state.character ? { ...state.character, ...characterUpdate } : null
      })),
      
      setLoading: (loading) => set({ isLoading: loading })
    }),
    {
      name: 'ninja-mmorpg-auth',
      partialize: (state) => ({
        user: state.user,
        character: state.character,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)