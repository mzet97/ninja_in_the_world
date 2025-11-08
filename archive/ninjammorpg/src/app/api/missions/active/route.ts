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

    // Get active mission for this character
    const { data: activeMission, error: missionError } = await supabase
      .from('missoes_personagem')
      .select(`
        *,
        missoes!inner(*)
      `)
      .eq('personagem_id', character.id)
      .eq('status', 'active')
      .single()

    if (missionError) {
      // No active mission is not an error
      return NextResponse.json({ mission: null })
    }

    return NextResponse.json({ mission: activeMission })

  } catch (error) {
    console.error('Active mission error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}