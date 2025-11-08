import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export interface EspionageAgent {
  id: string
  codinome: string
  nivel: number
  experiencia: number
  especialidade: string
  status: string
  taxa_sucesso: number
  missoes_bem_sucedidas: number
  missoes_falhadas: number
  ultima_missao?: string
}

export interface EspionageOperation {
  id: string
  tipo: string
  nivel_risco: string
  status: string
  objetivo: string
  chance_sucesso: number
  chance_descoberta: number
  tempo_execucao_horas: number
  custo_ouro: number
  alvo_dominio?: {
    id: string
    nome: string
    lider: {
      id: string
      nome: string
    }
  }
  alvo_personagem?: {
    id: string
    nome: string
    nivel: number
    vila: {
      id: string
      nome: string
    }
  }
  iniciada_em?: string
  concluida_em?: string
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user data with character
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select(`
        *,
        personagens!inner(*)
      `)
      .eq('id', user.id)
      .single()

    if (userError || !userData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const character = userData.personagens[0]

    // Get espionage agents for the character
    const { data: agents, error: agentsError } = await supabase
      .from('agentes_secretos')
      .select('*')
      .eq('personagem_id', character.id)
      .order('nivel', { ascending: false })

    if (agentsError) {
      console.error('Agents fetch error:', agentsError)
      return NextResponse.json({ error: 'Failed to fetch espionage agents' }, { status: 500 })
    }

    // Get espionage operations for the character's agents
    const { data: operations, error: operationsError } = await supabase
      .from('operacoes_espionagem')
      .select(`
        *,
        alvo_dominio:dominios!alvo_dominio_id(id, nome, lider_id),
        alvo_personagem:personagens!alvo_personagem_id(id, nome, nivel, vila_id)
      `)
      .in('agente_id', agents.map((a: any) => a.id))
      .order('criado_em', { ascending: false })

    if (operationsError) {
      console.error('Operations fetch error:', operationsError)
      return NextResponse.json({ error: 'Failed to fetch espionage operations' }, { status: 500 })
    }

    // Get diplomatic infractions involving the character's domain
    const { data: infractions, error: infractionsError } = await supabase
      .from('infracoes_diplomaticas')
      .select(`
        *,
        agressor_dominio:dominios!agressor_dominio_id(nome, lider_id),
        vitima_dominio:dominios!vitima_dominio_id(nome, lider_id)
      `)
      .or(`agressor_dominio_id.eq.${character.vila_id},vitima_dominio_id.eq.${character.vila_id}`)
      .order('data_ocorrencia', { ascending: false })
      .limit(10)

    if (infractionsError) {
      console.error('Infractions fetch error:', infractionsError)
    }

    // Get counter-intelligence operations for the character's domain
    const { data: counterIntel, error: counterIntelError } = await supabase
      .from('operacoes_contrainteligencia')
      .select(`
        *,
        dominio_protegido:dominios!dominio_protegido_id(nome)
      `)
      .eq('dominio_protegido_id', character.vila_id)
      .order('iniciada_em', { ascending: false })

    if (counterIntelError) {
      console.error('Counter-intelligence fetch error:', counterIntelError)
    }

    return NextResponse.json({
      agents: agents || [],
      operations: operations || [],
      infractions: infractions || [],
      counterIntelligence: counterIntel || [],
      character: {
        id: character.id,
        nome: character.nome,
        nivel: character.nivel,
        vila_id: character.vila_id
      }
    })

  } catch (error) {
    console.error('Espionage dashboard error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}