import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's village
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select('*, personagens!inner(*)')
      .eq('id', user.id)
      .single()

    if (userError || !userData?.personagens?.[0]?.dominio_id) {
      return NextResponse.json({ error: 'Not in a village' }, { status: 400 })
    }

    const userVillageId = userData.personagens[0].dominio_id

    // Get diplomacy relations for user's village
    const { data: relations, error: relationsError } = await supabase
      .from('diplomacia_vilarejo')
      .select(`
        *,
        vilarejo_alvo:dominios!diplomacia_vilarejo_vilarejo_alvo_id_fkey(nome, simbolo),
        vilarejo_origem:dominios!diplomacia_vilarejo_vilarejo_origem_id_fkey(nome, simbolo)
      `)
      .or(`vilarejo_origem_id.eq.${userVillageId},vilarejo_alvo_id.eq.${userVillageId}`)

    if (relationsError) {
      return NextResponse.json({ error: 'Failed to fetch diplomacy' }, { status: 500 })
    }

    // Get available villages for diplomacy (excluding user's village)
    const { data: availableVillages, error: villagesError } = await supabase
      .from('dominios')
      .select('id, nome, simbolo')
      .neq('id', userVillageId)

    if (villagesError) {
      return NextResponse.json({ error: 'Failed to fetch villages' }, { status: 500 })
    }

    return NextResponse.json({
      relations: relations || [],
      availableVillages: availableVillages || [],
      userVillageId
    })

  } catch (error) {
    console.error('Get diplomacy error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { targetVillageId, action, relationType } = body

    if (!targetVillageId || !action) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get user's village and check if they're the leader
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select('*, personagens!inner(*)')
      .eq('auth_id', user.id)
      .single()

    if (userError || !userData?.personagens?.[0]?.vilarejo_id) {
      return NextResponse.json({ error: 'Not in a village' }, { status: 400 })
    }

    const character = userData.personagens[0]
    const userVillageId = character.vilarejo_id

    // Get village details to check if user is leader
    const { data: villageData, error: villageError } = await supabase
      .from('vilarejos')
      .select('*')
      .eq('id', userVillageId)
      .single()

    if (villageError || !villageData) {
      return NextResponse.json({ error: 'Village not found' }, { status: 404 })
    }

    // Check if user is village leader
    if (villageData.lider_id !== character.id) {
      return NextResponse.json({ error: 'Only village leaders can perform diplomacy actions' }, { status: 403 })
    }

    // Check if target village exists
    const { data: targetVillage, error: targetError } = await supabase
      .from('dominios')
      .select('id')
      .eq('id', targetVillageId)
      .single()

    if (targetError || !targetVillage) {
      return NextResponse.json({ error: 'Target village not found' }, { status: 404 })
    }

    if (action === 'propose') {
      if (!relationType) {
        return NextResponse.json({ error: 'Relation type is required' }, { status: 400 })
      }

      // Check if relation already exists
      const { data: existingRelation } = await supabase
        .from('diplomacia_vilarejo')
        .select('id')
        .or(`and(vilarejo_origem_id.eq.${userVillageId},vilarejo_alvo_id.eq.${targetVillageId}),and(vilarejo_origem_id.eq.${targetVillageId},vilarejo_alvo_id.eq.${userVillageId})`)
        .single()

      if (existingRelation) {
        return NextResponse.json({ error: 'Diplomatic relation already exists' }, { status: 400 })
      }

      // Create new diplomatic relation
      const { error: createError } = await supabase
        .from('diplomacia_vilarejo')
        .insert({
          vilarejo_origem_id: userVillageId,
          vilarejo_alvo_id: targetVillageId,
          tipo_relacao: relationType,
          data_estabelecimento: new Date().toISOString()
        })

      if (createError) {
        return NextResponse.json({ error: 'Failed to create diplomatic relation' }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: `Proposed ${relationType} with the target village`
      })
    }

    if (action === 'change') {
      if (!relationType) {
        return NextResponse.json({ error: 'New relation type is required' }, { status: 400 })
      }

      // Update existing relation
      const { error: updateError } = await supabase
        .from('diplomacia_vilarejo')
        .update({
          tipo_relacao: relationType,
          data_estabelecimento: new Date().toISOString()
        })
        .or(`and(vilarejo_origem_id.eq.${userVillageId},vilarejo_alvo_id.eq.${targetVillageId}),and(vilarejo_origem_id.eq.${targetVillageId},vilarejo_alvo_id.eq.${userVillageId})`)

      if (updateError) {
        return NextResponse.json({ error: 'Failed to update diplomatic relation' }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: `Changed relation to ${relationType}`
      })
    }

    if (action === 'break') {
      // Remove diplomatic relation
      const { error: deleteError } = await supabase
        .from('diplomacia_vilarejo')
        .delete()
        .or(`and(vilarejo_origem_id.eq.${userVillageId},vilarejo_alvo_id.eq.${targetVillageId}),and(vilarejo_origem_id.eq.${targetVillageId},vilarejo_alvo_id.eq.${userVillageId})`)

      if (deleteError) {
        return NextResponse.json({ error: 'Failed to break diplomatic relation' }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: 'Broke diplomatic relation'
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })

  } catch (error) {
    console.error('Diplomacy action error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}