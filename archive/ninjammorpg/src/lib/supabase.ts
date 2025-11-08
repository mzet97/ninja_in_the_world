import { createClient } from '@supabase/supabase-js'
import { Database } from '../types/database.types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
  global: {
    headers: {
      'x-application-name': 'ninja-mmorp',
    },
  },
  db: {
    schema: 'public',
  },
})

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]

export type Usuario = Tables<'usuarios'>
export type Personagem = Tables<'personagens'>
export type Dominio = Tables<'dominios'>
export type RelacaoDiplomatica = Tables<'relacoes_diplomaticas'>
export type Guerra = Tables<'guerras'>
export type Combate = Tables<'combates'>
export type Missao = Tables<'missoes'>
export type Torneio = Tables<'torneios'>
export type EventoGlobal = Tables<'eventos_globais'>
export type EspiritoPrimordial = Tables<'espiritos_primordiais'>
export type TransformacaoAtiva = Tables<'transformacoes_ativas'>
export type CarteiraJogador = Tables<'carteiras_jogador'>
export type ItemMercado = Tables<'itens_mercado'>
export type Leilao = Tables<'leiloes'>
export type Notificacao = Tables<'notificacoes'>

export type StatusUsuario = Enums<'status_usuario'>
export type TipoDominio = Enums<'tipo_dominio'>
export type TipoRelacaoDiplomatica = Enums<'tipo_relacao_diplomatica'>
export type TipoTorneio = Enums<'tipo_torneio'>
export type TipoEventoGlobal = Enums<'tipo_evento_global'>
export type TipoCombate = Enums<'tipo_combate'>
export type TipoMissao = Enums<'tipo_missao'>
export type DificuldadeMissao = Enums<'dificuldade_missao'>
export type TipoMoeda = Enums<'tipo_moeda'>
export type TipoAnuncio = Enums<'tipo_anuncio'>
export type TipoLeilao = Enums<'tipo_leilao'>
export type FaseGuerra = Enums<'fase_guerra'>
export type TipoGuerra = Enums<'tipo_guerra'>

export * from './supabase-server'