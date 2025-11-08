import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get character
    const { data: character, error: charError } = await supabase
      .from('personagens')
      .select('id, nome, nivel, atributos, transformacao_atual')
      .eq('usuario_id', user.id)
      .single()

    if (charError || !character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 })
    }

    // Get available transformations based on character level and achievements
    const { data: transformations, error: transformError } = await supabase
      .from('transformacoes')
      .select('*')
      .lte('nivel_requerido', character.nivel)
      .order('nivel_requerido', { ascending: true })

    if (transformError) {
      console.error('Error fetching transformations:', transformError)
      return NextResponse.json({ error: 'Failed to fetch transformations' }, { status: 500 })
    }

    // Get character's unlocked transformations
    const { data: unlockedTransformations } = await supabase
      .from('transformacoes_desbloqueadas')
      .select('transformacao_id')
      .eq('personagem_id', character.id)

    const unlockedIds = unlockedTransformations?.map(t => t.transformacao_id) || []

    return NextResponse.json({ 
      character,
      transformations: transformations || [],
      unlockedTransformations: unlockedIds,
      currentTransformation: character.transformacao_atual
    })
  } catch (error) {
    console.error('Transformations GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { transformationId, action } = await request.json()

    if (!transformationId || !action) {
      return NextResponse.json({ error: 'Transformation ID and action required' }, { status: 400 })
    }

    // Get character
    const { data: character, error: charError } = await supabase
      .from('personagens')
      .select('id, nome, nivel, atributos, transformacao_atual')
      .eq('usuario_id', user.id)
      .single()

    if (charError || !character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 })
    }

    // Get transformation details
    const { data: transformation, error: transformError } = await supabase
      .from('transformacoes')
      .select('*')
      .eq('id', transformationId)
      .single()

    if (transformError || !transformation) {
      return NextResponse.json({ error: 'Transformation not found' }, { status: 404 })
    }

    // Check level requirement
    if (character.nivel < transformation.nivel_requerido) {
      return NextResponse.json({ 
        error: `Level ${transformation.nivel_requerido} required for this transformation` 
      }, { status: 400 })
    }

    // Check if transformation is unlocked
    const { data: unlockedTransform } = await supabase
      .from('transformacoes_desbloqueadas')
      .select('*')
      .eq('personagem_id', character.id)
      .eq('transformacao_id', transformationId)
      .single()

    if (!unlockedTransform && action === 'activate') {
      return NextResponse.json({ 
        error: 'Transformation not unlocked' 
      }, { status: 400 })
    }

    if (action === 'activate') {
      // Activate transformation
      const { error: updateError } = await supabase
        .from('personagens')
        .update({ transformacao_atual: transformationId })
        .eq('id', character.id)

      if (updateError) {
        console.error('Error activating transformation:', updateError)
        return NextResponse.json({ error: 'Failed to activate transformation' }, { status: 500 })
      }

      return NextResponse.json({ 
        success: true, 
        message: `Activated ${transformation.nome}!`,
        transformation: transformation
      })
    } else if (action === 'deactivate') {
      // Deactivate current transformation
      if (character.transformacao_atual !== transformationId) {
        return NextResponse.json({ error: 'This transformation is not active' }, { status: 400 })
      }

      const { error: updateError } = await supabase
        .from('personagens')
        .update({ transformacao_atual: null })
        .eq('id', character.id)

      if (updateError) {
        console.error('Error deactivating transformation:', updateError)
        return NextResponse.json({ error: 'Failed to deactivate transformation' }, { status: 500 })
      }

      return NextResponse.json({ 
        success: true, 
        message: `Deactivated ${transformation.nome}` 
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Transformations POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}