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

    const { auctionId, bidAmount } = await request.json()

    if (!auctionId || !bidAmount || bidAmount <= 0) {
      return NextResponse.json({ error: 'Invalid bid data' }, { status: 400 })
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

    // Get auction details
    const { data: auction, error: auctionError } = await supabase
      .from('leiloes')
      .select(`
        *,
        item:marketplace_items!leiloes_item_id_fkey(*),
        vendedor:personagens!leiloes_vendedor_id_fkey(nome)
      `)
      .eq('id', auctionId)
      .eq('status', 'active')
      .single()

    if (auctionError || !auction) {
      return NextResponse.json({ error: 'Auction not found or not active' }, { status: 404 })
    }

    // Check if auction has ended
    const now = new Date()
    const auctionEnd = new Date(auction.data_fim)
    if (now >= auctionEnd) {
      return NextResponse.json({ error: 'Auction has ended' }, { status: 400 })
    }

    // Check if bid is higher than current bid
    if (bidAmount <= auction.lance_atual) {
      return NextResponse.json({ 
        error: `Bid must be higher than current bid of ${auction.lance_atual}` 
      }, { status: 400 })
    }

    // Check if buyer has enough coins
    if (character.coins < bidAmount) {
      return NextResponse.json({ error: 'Insufficient coins' }, { status: 400 })
    }

    // Check if buyer is not the seller
    if (character.id === auction.vendedor_id) {
      return NextResponse.json({ error: 'Cannot bid on your own auction' }, { status: 400 })
    }

    // Start transaction
    const { error: transactionError } = await supabase.rpc('place_auction_bid', {
      p_auction_id: auctionId,
      p_bidder_id: character.id,
      p_bid_amount: bidAmount,
      p_previous_bid: auction.lance_atual
    })

    if (transactionError) {
      console.error('Bid transaction error:', transactionError)
      return NextResponse.json({ error: 'Bid transaction failed' }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      message: `Successfully placed bid of ${bidAmount} coins!` 
    })
  } catch (error) {
    console.error('Auction bid error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}