"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface EventItem { id: string; nome: string; recompensa: { ryo: number; exp: number } }

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/events');
        const json = await res.json();
        if (json.success) setEvents(json.data);
        else setMessage('Falha ao carregar eventos');
      } catch {
        setMessage('Erro ao carregar eventos');
      }
    };
    load();
  }, []);

  const participate = async (eventId: string) => {
    setMessage(null);
    try {
      const res = await fetch('/api/events', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId })
      });
      const json = await res.json();
      if (json.success) setMessage(`Participou de ${eventId}. Recompensa: +${json.data.reward.ryo} Ryo, +${json.data.reward.exp} EXP`);
      else setMessage(json.error || 'Falha ao participar');
    } catch { setMessage('Erro ao participar'); }
  };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">Eventos</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/events" className="text-white font-bold">Eventos</Link>
            <Link href="/tournaments" className="text-white/70 hover:text-white">Torneios</Link>
          </nav>
        </header>
        <main className="mt-6">
          {message && <div className="bg-[#271c1c] border border-[#392828] rounded p-3 mb-4">{message}</div>}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {events.map(ev => (
              <li key={ev.id} className="bg-[#271c1c] border border-[#392828] rounded p-4">
                <p className="font-semibold">{ev.nome}</p>
                <p className="text-sm text-[#b99d9d]">Recompensa: +{ev.recompensa.ryo} Ryo, +{ev.recompensa.exp} EXP</p>
                <button onClick={() => participate(ev.id)} className="mt-2 bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-1 rounded text-sm font-bold">Participar</button>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}