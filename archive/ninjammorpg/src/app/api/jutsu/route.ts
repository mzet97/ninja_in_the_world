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

    // Get available jutsu based on character level and techniques
    const { data: jutsuData, error: jutsuError } = await supabase
      .from('tecnicas')
      .select(`
        *,
        elemento:elementos(*)
      `)
      .or(`nivel_requisito.lte.${character.nivel},personagem_id.eq.${character.id}`)
      .order('nivel_requisito', { ascending: true })

    if (jutsuError) {
      return NextResponse.json({ error: 'Failed to fetch jutsu' }, { status: 500 })
    }

    return NextResponse.json({
      jutsu: jutsuData || [],
      characterTechniques: character.tecnicas || []
    })

  } catch (error) {
    console.error('Get jutsu error:', error)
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
    const { jutsuId, action } = body

    if (!jutsuId || !action) {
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

    // Get jutsu details
    const { data: jutsuData, error: jutsuError } = await supabase
      .from('tecnicas')
      .select('*')
      .eq('id', jutsuId)
      .single()

    if (jutsuError || !jutsuData) {
      return NextResponse.json({ error: 'Jutsu not found' }, { status: 404 })
    }

    // Check if character meets requirements
    if (character.nivel < jutsuData.nivel_requisito) {
      return NextResponse.json({ error: 'Level requirement not met' }, { status: 400 })
    }

    const currentTechniques = character.tecnicas || []

    if (action === 'learn') {
      // Check if character already knows the jutsu
      if (currentTechniques.includes(jutsuData.nome)) {
        return NextResponse.json({ error: 'Already learned this jutsu' }, { status: 400 })
      }

      // Add jutsu to character's techniques
      const newTechniques = [...currentTechniques, jutsuData.nome]
      
      const { error: updateError } = await supabase
        .from('personagens')
        .update({ tecnicas: newTechniques })
        .eq('id', character.id)

      if (updateError) {
        return NextResponse.json({ error: 'Failed to learn jutsu' }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: `Learned ${jutsuData.nome}!`,
        techniques: newTechniques
      })
    }

    if (action === 'forget') {
      // Remove jutsu from character's techniques
      const newTechniques = currentTechniques.filter(tech => tech !== jutsuData.nome)
      
      const { error: updateError } = await supabase
        .from('personagens')
        .update({ tecnicas: newTechniques })
        .eq('id', character.id)

      if (updateError) {
        return NextResponse.json({ error: 'Failed to forget jutsu' }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: `Forgot ${jutsuData.nome}!`,
        techniques: newTechniques
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })

  } catch (error) {
    console.error('Jutsu action error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}