import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createIdempotencyService } from '@/lib/idempotency/service'
import { withIdempotency } from '@/lib/idempotency/middleware'

interface AttackRequest {
  targetId: string
  attackType: 'physical' | 'ninjutsu' | 'taijutsu' | 'genjutsu'
  jutsuName?: string
  tournamentMatchId?: string
}

interface CombatResult {
  success: boolean
  damage: number
  attacker: {
    id: string
    name: string
    health: number
    maxHealth: number
    chakra: number
    maxChakra: number
  }
  defender: {
    id: string
    name: string
    health: number
    maxHealth: number
    chakra: number
    maxChakra: number
  }
  combatLog: string[]
  experienceGained: number
  coinsGained: number
}

/**
 * Handler principal com idempotência
 */
async function attackHandler(request: NextRequest, context: { userId: string }) {
  try {
    const supabase = createClient()
    const { userId } = context
    
    const body = await request.json()
    const { targetId, attackType, jutsuName, tournamentMatchId } = body

    if (!targetId || !attackType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get attacker data (current user)
    const { data: attackerData, error: attackerError } = await supabase
      .from('usuarios')
      .select(`
        *,
        personagens!inner(*)
      `)
      .eq('id', userId)
      .single()

    if (attackerError || !attackerData) {
      return NextResponse.json({ error: 'Attacker not found' }, { status: 404 })
    }

    const attacker = attackerData.personagens[0]

    // Get defender data
    const { data: defenderData, error: defenderError } = await supabase
      .from('personagens')
      .select(`
        *,
        usuarios!inner(*)
      `)
      .eq('id', targetId)
      .single()

    if (defenderError || !defenderData) {
      return NextResponse.json({ error: 'Defender not found' }, { status: 404 })
    }

    const defender = defenderData

    // Check if both characters are alive
    if (attacker.vida_atual <= 0) {
      return NextResponse.json({ error: 'Attacker is unconscious' }, { status: 400 })
    }

    if (defender.vida_atual <= 0) {
      return NextResponse.json({ error: 'Defender is unconscious' }, { status: 400 })
    }

    // Calculate damage based on attack type and stats
    let baseDamage = 0
    let chakraCost = 0
    const combatLog: string[] = []

    // Check if using a specific jutsu
    if (jutsuName) {
      const { data: jutsuData, error: jutsuError } = await supabase
        .from('tecnicas')
        .select('*')
        .eq('nome', jutsuName)
        .single()

      if (!jutsuError && jutsuData) {
        // Check if character knows this jutsu
        const { data: knownJutsu } = await supabase
          .from('personagens_tecnicas')
          .select('tecnica_id')
          .eq('personagem_id', attacker.id)
          .eq('tecnica_id', jutsuData.id)
          .single()

        if (!knownJutsu) {
          return NextResponse.json({ error: 'Character does not know this jutsu' }, { status: 400 })
        }

        // Use jutsu stats
        baseDamage = jutsuData.dano_base
        chakraCost = jutsuData.custo_chakra
        const jutsuMultiplier = jutsuData.multiplicador || 1.5
        
        // Apply stat bonuses based on jutsu type
        switch (jutsuData.tipo) {
          case 'ninjutsu':
            baseDamage += Math.floor(attacker.ninjutsu * 0.5)
            break
          case 'taijutsu':
            baseDamage += Math.floor(attacker.taijutsu * 0.4)
            break
          case 'genjutsu':
            baseDamage += Math.floor(attacker.genjutsu * 0.6)
            break
        }
        
        baseDamage = Math.floor(baseDamage * jutsuMultiplier)
        combatLog.push(`${attacker.nome} uses ${jutsuName}!`)
      } else {
        // Fallback to basic attack if jutsu not found
        jutsuName = undefined
      }
    }
    
    // Basic attack calculation if no jutsu or jutsu not found
    if (!jutsuName) {
      switch (attackType) {
        case 'physical':
          baseDamage = Math.floor(attacker.forca * 0.8 + Math.random() * 20)
          chakraCost = 5
          combatLog.push(`${attacker.nome} attacks with a physical strike!`)
          break
        case 'ninjutsu':
          baseDamage = Math.floor(attacker.ninjutsu * 1.2 + Math.random() * 30)
          chakraCost = 15
          combatLog.push(`${attacker.nome} casts a ninjutsu technique!`)
          break
        case 'taijutsu':
          baseDamage = Math.floor(attacker.taijutsu * 1.0 + Math.random() * 25)
          chakraCost = 8
          combatLog.push(`${attacker.nome} performs a taijutsu combo!`)
          break
        case 'genjutsu':
          baseDamage = Math.floor(attacker.genjutsu * 1.1 + Math.random() * 35)
          chakraCost = 20
          combatLog.push(`${attacker.nome} casts an illusion technique!`)
          break
      }
    }

    // Check if attacker has enough chakra
    if (attacker.chakra_atual < chakraCost) {
      return NextResponse.json({ error: 'Not enough chakra' }, { status: 400 })
    }

    // Calculate defense and final damage
    const defense = Math.floor(defender.defesa * 0.3)
    const finalDamage = Math.max(1, baseDamage - defense)

    // Apply damage to defender
    const newDefenderHealth = Math.max(0, defender.vida_atual - finalDamage)
    
    // Apply chakra cost to attacker
    const newAttackerChakra = Math.max(0, attacker.chakra_atual - chakraCost)

    // Update defender health
    await supabase
      .from('personagens')
      .update({ vida_atual: newDefenderHealth })
      .eq('id', defender.id)

    // Update attacker chakra
    await supabase
      .from('personagens')
      .update({ chakra_atual: newAttackerChakra })
      .eq('id', attacker.id)

    combatLog.push(`${defender.nome} takes ${finalDamage} damage!`)

    // Calculate rewards if defender is defeated
    let experienceGained = 0
    let coinsGained = 0

    if (newDefenderHealth <= 0) {
      // Tournament match handling
      if (tournamentMatchId) {
        // Get tournament match data
        const { data: tournamentMatch } = await supabase
          .from('partidas_torneio')
          .select('torneio_id')
          .eq('id', tournamentMatchId)
          .single()

        if (tournamentMatch) {
          // Update tournament match result
          const winnerId = attacker.id
          await supabase
            .from('partidas_torneio')
            .update({ 
              vencedor_id: winnerId,
              status: 'finalizado',
              data_fim: new Date().toISOString()
            })
            .eq('id', tournamentMatchId)

          // Update tournament participant stats
          await supabase
            .from('participantes_torneio')
            .update({ vitorias: (attacker.vitorias_torneio || 0) + 1 })
            .eq('personagem_id', attacker.id)
            .eq('torneio_id', tournamentMatch.torneio_id)

          // Update loser stats
          await supabase
            .from('participantes_torneio')
            .update({ derrotas: (defender.derrotas_torneio || 0) + 1 })
            .eq('personagem_id', defender.id)
            .eq('torneio_id', tournamentMatch.torneio_id)

          combatLog.push(`${defender.nome} has been defeated in the tournament!`)
          combatLog.push(`${attacker.nome} advances to the next round!`)
        }
      } else {
        // Regular combat rewards
        experienceGained = Math.floor(defender.nivel * 50 + Math.random() * 100)
        coinsGained = Math.floor(defender.nivel * 20 + Math.random() * 50)

        // Update attacker experience and coins
        await supabase
          .from('personagens')
          .update({ 
            experiencia: attacker.experiencia + experienceGained,
            moedas: attacker.moedas + coinsGained
          })
          .eq('id', attacker.id)

        combatLog.push(`${defender.nome} has been defeated!`)
        combatLog.push(`${attacker.nome} gains ${experienceGained} experience and ${coinsGained} coins!`)
      }
    }

    // Create combat notification for defender
    await supabase.from('notificacoes').insert({
      usuario_id: defender.usuarios[0].id,
      titulo: 'Combat Alert',
      mensagem: `${attacker.nome} attacked you with ${attackType} for ${finalDamage} damage!`,
      tipo: 'combate',
      lido: false
    })

    const result: CombatResult = {
      success: true,
      damage: finalDamage,
      attacker: {
        id: attacker.id,
        name: attacker.nome,
        health: attacker.vida_atual,
        maxHealth: attacker.vida_maxima,
        chakra: newAttackerChakra,
        maxChakra: attacker.chakra_maximo
      },
      defender: {
        id: defender.id,
        name: defender.nome,
        health: newDefenderHealth,
        maxHealth: defender.vida_maxima,
        chakra: defender.chakra_atual,
        maxChakra: defender.chakra_maximo
      },
      combatLog,
      experienceGained,
      coinsGained
    }

    return NextResponse.json(result)

  } catch (error) {
    console.error('Combat attack error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * Exporta função POST com idempotência
 */
export const POST = withIdempotency(attackHandler, createIdempotencyService(createClient()))