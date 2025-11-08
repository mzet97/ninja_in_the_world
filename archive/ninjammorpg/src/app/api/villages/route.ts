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

    // Get all villages with their details
    const { data: villages, error: villagesError } = await supabase
      .from('dominios')
      .select(`
        *,
        lider:personagens!dominios_lider_id_fkey(nome, nivel),
        diplomacia_vilarejo_vilarejo_lider_idTovilarejos:diplomacia_vilarejo!diplomacia_vilarejo_vilarejo_lider_id_fkey(
          tipo_relacao,
          vilarejo_alvo:dominios!diplomacia_vilarejo_vilarejo_alvo_id_fkey(nome)
        )
      `)
      .order('nome')

    if (villagesError) {
      return NextResponse.json({ error: 'Failed to fetch villages' }, { status: 500 })
    }

    // Get user's village if they have one
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select('*, personagens!inner(*)')
      .eq('id', user.id)
      .single()

    let userVillage = null
    if (userData?.personagens?.[0]?.dominio_id) {
      const { data: villageData } = await supabase
        .from('dominios')
        .select('*')
        .eq('id', userData.personagens[0].dominio_id)
        .single()
      userVillage = villageData
    }

    return NextResponse.json({
      villages: villages || [],
      userVillage
    })

  } catch (error) {
    console.error('Get villages error:', error)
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
    const { villageId, action } = body

    if (!villageId || !action) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get user character
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select('*, personagens!inner(*)')
      .eq('id', user.id)
      .single()

    if (userError || !userData?.personagens?.[0]) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 })
    }

    const character = userData.personagens[0]

    // Get village details
    const { data: villageData, error: villageError } = await supabase
      .from('vilarejos')
      .select('*')
      .eq('id', villageId)
      .single()

    if (villageError || !villageData) {
      return NextResponse.json({ error: 'Village not found' }, { status: 404 })
    }

    if (action === 'join') {
      // Check if character is already in a village
      if (character.vilarejo_id) {
        return NextResponse.json({ error: 'Already in a village' }, { status: 400 })
      }

      // Check level requirement
      if (character.nivel < villageData.nivel_requisito) {
        return NextResponse.json({ error: 'Level requirement not met' }, { status: 400 })
      }

      // Join village
    const { error: updateError } = await supabase
      .from('personagens')
      .update({ dominio_id: villageId })
      .eq('id', character.id)

      if (updateError) {
        return NextResponse.json({ error: 'Failed to join village' }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: `Joined ${villageData.nome}!`
      })
    }

    if (action === 'leave') {
      // Check if character is in this village
    if (character.dominio_id !== villageId) {
      return NextResponse.json({ error: 'Not in this village' }, { status: 400 })
    }

    // Leave village
    const { error: updateError } = await supabase
      .from('personagens')
      .update({ dominio_id: null })
      .eq('id', character.id)

      if (updateError) {
        return NextResponse.json({ error: 'Failed to leave village' }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: `Left ${villageData.nome}!`
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })

  } catch (error) {
    console.error('Village action error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}