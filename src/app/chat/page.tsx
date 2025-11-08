"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

type Channel = 'global' | 'guild' | 'region';
interface ChatMessage { id: string; channel: Channel; author: string; content: string; created_at: string }

export default function ChatPage() {
  const [channel, setChannel] = useState<Channel>('global');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const load = async (c: Channel) => {
    try {
      const res = await fetch(`/api/chat?channel=${c}`);
      const json = await res.json();
      if (json.success) setMessages(json.data);
    } catch {
      setStatus('Falha ao carregar mensagens');
    }
  };

  useEffect(() => { load(channel); }, [channel]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [messages]);

  const send = async () => {
    const content = input.trim();
    if (!content) return;
    setStatus(null);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, content })
      });
      const json = await res.json();
      if (json.success) {
        setMessages(prev => [...prev, json.data]);
        setInput('');
      } else setStatus(json.error || 'Falha ao enviar');
    } catch { setStatus('Erro ao enviar'); }
  };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">Chat</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/chat" className="text-white font-bold">Chat</Link>
          </nav>
        </header>
        <main className="mt-6 space-y-4">
          <div className="flex gap-2">
            {(['global','guild','region'] as Channel[]).map(c => (
              <button key={c} onClick={() => setChannel(c)} className={`px-3 py-1 rounded text-sm font-bold ${channel===c ? 'bg-[#d41111]' : 'bg-[#271c1c] border border-[#392828]'}`}>{c}</button>
            ))}
          </div>
          {status && <div className="bg-[#271c1c] border border-[#392828] rounded p-3">{status}</div>}
          <div ref={listRef} className="h-80 overflow-y-auto bg-[#271c1c] border border-[#392828] rounded p-3 space-y-2">
            {messages.map(m => (
              <div key={m.id} className="text-sm"><span className="text-[#b99d9d]">[{m.channel}]</span> <span className="font-semibold">{m.author}</span>: {m.content}</div>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={input} onChange={e => setInput(e.target.value)} className="flex-1 bg-[#271c1c] border border-[#392828] rounded px-3 py-2" placeholder="Digite sua mensagem..." />
            <button onClick={send} className="bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-2 rounded text-sm font-bold">Enviar</button>
          </div>
        </main>
      </div>
    </div>
  );
}