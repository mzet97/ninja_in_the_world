import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { itemId } = await request.json()

    if (!itemId) {
      return NextResponse.json({ error: 'Item ID required' }, { status: 400 })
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

    // Get item details
    const { data: item, error: itemError } = await supabase
      .from('marketplace_items')
      .select('*')
      .eq('id', itemId)
      .eq('status', 'available')
      .single()

    if (itemError || !item) {
      return NextResponse.json({ error: 'Item not found or not available' }, { status: 404 })
    }

    // Check if buyer has enough coins
    if (character.coins < item.preco) {
      return NextResponse.json({ error: 'Insufficient coins' }, { status: 400 })
    }

    // Get seller details
    const { data: seller, error: sellerError } = await supabase
      .from('personagens')
      .select('id, nome, coins')
      .eq('id', item.vendedor_id)
      .single()

    if (sellerError || !seller) {
      return NextResponse.json({ error: 'Seller not found' }, { status: 404 })
    }

    // Start transaction
    const { error: transactionError } = await supabase.rpc('purchase_marketplace_item', {
      p_item_id: itemId,
      p_buyer_id: character.id,
      p_seller_id: seller.id,
      p_price: item.preco
    })

    if (transactionError) {
      console.error('Transaction error:', transactionError)
      return NextResponse.json({ error: 'Purchase transaction failed' }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      message: `Successfully purchased ${item.nome}!` 
    })
  } catch (error) {
    console.error('Marketplace purchase error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}