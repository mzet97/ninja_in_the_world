"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface AchievementItem { id: string; nome: string; descricao: string; recompensa: { ryo: number; exp: number } }

export default function AchievementsPage() {
  const [items, setItems] = useState<AchievementItem[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/achievements');
        const json = await res.json();
        if (json.success) setItems(json.data);
        else setMessage('Falha ao carregar conquistas');
      } catch {
        setMessage('Erro ao carregar conquistas');
      }
    };
    load();
  }, []);

  const claim = async (id: string) => {
    setMessage(null);
    try {
      const res = await fetch('/api/achievements', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ achievementId: id })
      });
      const json = await res.json();
      if (json.success) setMessage(`Conquista resgatada: +${json.data.reward.ryo} Ryo, +${json.data.reward.exp} EXP`);
      else setMessage(json.error || 'Falha ao resgatar');
    } catch { setMessage('Erro ao resgatar conquista'); }
  };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">Conquistas</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/achievements" className="text-white font-bold">Conquistas</Link>
          </nav>
        </header>
        <main className="mt-6">
          {message && <div className="bg-[#271c1c] border border-[#392828] rounded p-3 mb-4">{message}</div>}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.map(it => (
              <li key={it.id} className="bg-[#271c1c] border border-[#392828] rounded p-4">
                <p className="font-semibold">{it.nome}</p>
                <p className="text-sm text-[#b99d9d]">{it.descricao}</p>
                <p className="text-xs text-[#b99d9d]">Recompensa: +{it.recompensa.ryo} Ryo, +{it.recompensa.exp} EXP</p>
                <button onClick={() => claim(it.id)} className="mt-2 bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-1 rounded text-sm font-bold">Resgatar</button>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}