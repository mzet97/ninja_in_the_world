import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { QuestService } from '@/services/questService';
import { QuestRewardService } from '@/services/questRewardService';
import { QuestType } from '@/types/quest';

// GET /api/quests - Get all quests with optional filtering
export async function GET(request: NextRequest) {
  try {
    const questService = new QuestService();
    
    const { searchParams } = new URL(request.url);
    const filter = {
      type: searchParams.get('type')?.split(',').filter(Boolean) as QuestType[],
      difficulty: searchParams.get('difficulty')?.split(',').filter(Boolean) as ('easy' | 'medium' | 'hard' | 'extreme')[],
      level_min: searchParams.get('level_min') ? parseInt(searchParams.get('level_min')!) : undefined,
      level_max: searchParams.get('level_max') ? parseInt(searchParams.get('level_max')!) : undefined,
      is_repeatable: searchParams.get('is_repeatable') ? searchParams.get('is_repeatable') === 'true' : undefined,
      search_query: searchParams.get('search') || undefined
    };

    const quests = await questService.getQuests(filter);
    
    return NextResponse.json({
      success: true,
      data: quests
    });
  } catch (error) {
    console.error('Error fetching quests:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch quests',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST /api/quests - Create a new quest (admin only)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    
    // Check if user is admin
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check admin role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      );
    }

    const questData = await request.json();
    
    // Create quest directly using supabase
    const { data: newQuest, error } = await supabase
      .from('quests')
      .insert(questData)
      .select()
      .single();

    if (error) throw error;
    
    return NextResponse.json({
      success: true,
      data: newQuest
    });
  } catch (error) {
    console.error('Error creating quest:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create quest',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}