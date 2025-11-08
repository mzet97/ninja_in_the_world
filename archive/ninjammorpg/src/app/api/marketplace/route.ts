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

    // Get query parameters
    const searchParams = request.nextUrl.searchParams
    const category = searchParams.get('category')
    const minPrice = searchParams.get('minPrice')
    const maxPrice = searchParams.get('maxPrice')
    const search = searchParams.get('search')

    // Build query
    let query = supabase
      .from('marketplace_items')
      .select(`
        *,
        vendedor:personagens!marketplace_items_vendedor_id_fkey(nome, nivel),
        comprador:personagens!marketplace_items_comprador_id_fkey(nome)
      `)
      .eq('status', 'available')
      .order('created_at', { ascending: false })

    // Apply filters
    if (category) {
      query = query.eq('categoria', category)
    }
    if (minPrice) {
      query = query.gte('preco', parseInt(minPrice))
    }
    if (maxPrice) {
      query = query.lte('preco', parseInt(maxPrice))
    }
    if (search) {
      query = query.or(`nome.ilike.%${search}%,descricao.ilike.%${search}%`)
    }

    const { data: items, error } = await query

    if (error) {
      console.error('Error fetching marketplace items:', error)
      return NextResponse.json({ error: 'Failed to fetch marketplace items' }, { status: 500 })
    }

    return NextResponse.json({ items })
  } catch (error) {
    console.error('Marketplace GET error:', error)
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

    const body = await request.json()
    const { itemName, itemType, description, price, quantity = 1 } = body

    if (!itemName || !itemType || !description || !price || price <= 0) {
      return NextResponse.json({ error: 'Invalid item data' }, { status: 400 })
    }

    // Get character
    const { data: character, error: charError } = await supabase
      .from('personagens')
      .select('id, nome, nivel, coins')
      .eq('usuario_id', user.id)
      .single()

    if (charError || !character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 })
    }

    // Create marketplace item
    const { data: item, error: itemError } = await supabase
      .from('marketplace_items')
      .insert({
        nome: itemName,
        tipo: itemType,
        descricao: description,
        preco: price,
        quantidade: quantity,
        vendedor_id: character.id,
        categoria: getCategory(itemType),
        status: 'available'
      })
      .select()
      .single()

    if (itemError) {
      console.error('Error creating marketplace item:', itemError)
      return NextResponse.json({ error: 'Failed to create marketplace item' }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      item,
      message: 'Item listed successfully!' 
    })
  } catch (error) {
    console.error('Marketplace POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

function getCategory(itemType: string): string {
  const categories: { [key: string]: string } = {
    'weapon': 'equipment',
    'armor': 'equipment',
    'accessory': 'equipment',
    'consumable': 'consumable',
    'material': 'material',
    'scroll': 'jutsu',
    'artifact': 'special'
  }
  return categories[itemType.toLowerCase()] || 'misc'
}