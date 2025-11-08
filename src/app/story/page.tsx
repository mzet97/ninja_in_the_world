"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Chapter { id: string; title: string }

export default function StoryPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/story/progress');
        const json = await res.json();
        if (json.success) setChapters(json.data);
        else setMessage('Falha ao carregar capítulos');
      } catch {
        setMessage('Erro ao carregar capítulos');
      }
    };
    load();
  }, []);

  const unlock = async (chapterId: string) => {
    setMessage(null);
    try {
      const res = await fetch('/api/story/progress', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId })
      });
      const json = await res.json();
      if (json.success) setMessage(`Capítulo desbloqueado: ${chapterId}`);
      else setMessage(json.error || 'Falha ao desbloquear capítulo');
    } catch { setMessage('Erro ao desbloquear capítulo'); }
  };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">História</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/missions" className="text-white/70 hover:text-white">Missões</Link>
            <Link href="/story" className="text-white font-bold">História</Link>
          </nav>
        </header>
        <main className="mt-6">
          {message && <div className="bg-[#271c1c] border border-[#392828] rounded p-3 mb-4">{message}</div>}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {chapters.map(ch => (
              <li key={ch.id} className="bg-[#271c1c] border border-[#392828] rounded p-4">
                <p className="font-semibold">{ch.title}</p>
                <button onClick={() => unlock(ch.id)} className="mt-2 bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-1 rounded text-sm font-bold">Desbloquear</button>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}