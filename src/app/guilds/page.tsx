"use client";
import Link from 'next/link';
import { useState } from 'react';

export default function GuildsPage() {
  const [msg, setMsg] = useState<string | null>(null);

  const onCreate = (e: React.FormEvent) => { e.preventDefault(); setMsg('Guilda criada (stub).'); };
  const onInvite = (e: React.FormEvent) => { e.preventDefault(); setMsg('Convite enviado (stub).'); };
  const onJoin = (e: React.FormEvent) => { e.preventDefault(); setMsg('Solicitação enviada (stub).'); };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">Guildas</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/guilds" className="text-white font-bold">Guildas</Link>
          </nav>
        </header>
        <main className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {msg && <div className="sm:col-span-3 bg-[#271c1c] border border-[#392828] rounded p-3">{msg}</div>}
          <section className="bg-[#271c1c] border border-[#392828] rounded p-4">
            <h2 className="font-semibold mb-2">Criar Guilda</h2>
            <form onSubmit={onCreate} className="space-y-2">
              <input placeholder="Nome da guilda" className="w-full bg-[#1f1515] border border-[#392828] rounded px-3 py-2" />
              <button className="bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-2 rounded text-sm font-bold w-full">Criar</button>
            </form>
          </section>
          <section className="bg-[#271c1c] border border-[#392828] rounded p-4">
            <h2 className="font-semibold mb-2">Enviar Convite</h2>
            <form onSubmit={onInvite} className="space-y-2">
              <input placeholder="ID do jogador" className="w-full bg-[#1f1515] border border-[#392828] rounded px-3 py-2" />
              <button className="bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-2 rounded text-sm font-bold w-full">Convidar</button>
            </form>
          </section>
          <section className="bg-[#271c1c] border border-[#392828] rounded p-4">
            <h2 className="font-semibold mb-2">Entrar em Guilda</h2>
            <form onSubmit={onJoin} className="space-y-2">
              <input placeholder="Código da guilda" className="w-full bg-[#1f1515] border border-[#392828] rounded px-3 py-2" />
              <button className="bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-2 rounded text-sm font-bold w-full">Solicitar Entrada</button>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}