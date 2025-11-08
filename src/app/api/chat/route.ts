import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

type Channel = 'global' | 'guild' | 'region';

interface ChatMessage {
  id: string;
  channel: Channel;
  author: string;
  content: string;
  created_at: string;
}

const MOCK_MESSAGES: ChatMessage[] = [
  { id: 'm1', channel: 'global', author: 'Kage', content: 'Bem-vindo ao chat global!', created_at: new Date().toISOString() },
  { id: 'm2', channel: 'region', author: 'Ninja', content: 'Patrulhando a região oeste...', created_at: new Date().toISOString() },
];

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const channel = (url.searchParams.get('channel') as Channel) || 'global';
    const msgs = MOCK_MESSAGES.filter(m => m.channel === channel);
    return NextResponse.json({ success: true, data: msgs });
  } catch (err) {
    console.error('Erro listando mensagens do chat:', err);
    return NextResponse.json({
      success: false,
      error: {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'Unexpected error listing chat messages',
        instance: request.url,
      }
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  try {
    const body = await request.json();
    const channel: Channel = body.channel || 'global';
    const content: string = body.content || '';
    if (!content || content.trim().length === 0) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/validation-failed', title: 'Validation Failed', status: 400, detail: 'Mensagem vazia', instance: request.url }
      }, { status: 400 });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/unauthorized', title: 'Unauthorized', status: 401, detail: 'Auth required', instance: request.url }
      }, { status: 401 });
    }

    // Stub de persistência: apenas ecoa a mensagem como se estivesse salva
    const newMsg: ChatMessage = {
      id: `mock-${Date.now()}`,
      channel,
      author: user.email || user.id,
      content,
      created_at: new Date().toISOString(),
    };
    return NextResponse.json({ success: true, data: newMsg });
  } catch (err) {
    console.error('Erro ao enviar mensagem do chat:', err);
    return NextResponse.json({
      success: false,
      error: { type: '/errors/internal-server-error', title: 'Internal Server Error', status: 500, detail: 'Unexpected error sending chat message', instance: request.url }
    }, { status: 500 });
  }
}