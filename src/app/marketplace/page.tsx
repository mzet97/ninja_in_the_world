"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface MarketplaceItem { id: string; item_id: string; nome: string; descricao?: string; preco: number; quantidade: number; precoComImposto?: number }

export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [tax, setTax] = useState(0.05);
  const [form, setForm] = useState({ itemId: '', nome: '', descricao: '', preco: 0, quantidade: 1 });
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch(`/api/marketplace?tax=${tax}`);
      const json = await res.json();
      if (json.success) setItems(json.data);
      else setMsg('Falha ao carregar marketplace');
    } catch { setMsg('Erro ao carregar marketplace'); }
  };

  useEffect(() => { load(); }, [tax]);

  const list = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await fetch('/api/marketplace', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (json.success) { setMsg('Item listado com sucesso'); load(); }
      else setMsg(json.error || 'Falha ao listar item');
    } catch { setMsg('Erro ao listar item'); }
  };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">Mercado de Jogadores</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/marketplace" className="text-white font-bold">Mercado</Link>
          </nav>
        </header>
        <main className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <label className="text-sm text-[#b99d9d]">Imposto</label>
              <input type="number" step="0.01" min={0} max={0.3} value={tax} onChange={e => setTax(Number(e.target.value))} className="w-24 bg-[#271c1c] border border-[#392828] rounded px-2 py-1" />
            </div>
            {msg && <div className="bg-[#271c1c] border border-[#392828] rounded p-3">{msg}</div>}
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {items.map(it => (
                <li key={it.id} className="bg-[#271c1c] border border-[#392828] rounded p-4">
                  <p className="font-semibold">{it.nome}</p>
                  {it.descricao && <p className="text-sm text-[#b99d9d]">{it.descricao}</p>}
                  <p className="text-sm">Preço: {it.preco} Ryo</p>
                  <p className="text-sm">Preço c/ Imposto: {it.precoComImposto ?? Math.round(it.preco * (1 + tax))} Ryo</p>
                  <p className="text-xs text-[#b99d9d]">Qtd: {it.quantidade}</p>
                </li>
              ))}
            </ul>
          </section>
          <aside className="space-y-3">
            <h2 className="text-lg font-bold">Listar Item</h2>
            <form onSubmit={list} className="space-y-2">
              <input placeholder="Item ID" value={form.itemId} onChange={e => setForm(f => ({ ...f, itemId: e.target.value }))} className="w-full bg-[#271c1c] border border-[#392828] rounded px-3 py-2" />
              <input placeholder="Nome" value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} className="w-full bg-[#271c1c] border border-[#392828] rounded px-3 py-2" />
              <input placeholder="Descrição" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} className="w-full bg-[#271c1c] border border-[#392828] rounded px-3 py-2" />
              <input type="number" placeholder="Preço" value={form.preco} onChange={e => setForm(f => ({ ...f, preco: Number(e.target.value) }))} className="w-full bg-[#271c1c] border border-[#392828] rounded px-3 py-2" />
              <input type="number" placeholder="Quantidade" value={form.quantidade} onChange={e => setForm(f => ({ ...f, quantidade: Number(e.target.value) }))} className="w-full bg-[#271c1c] border border-[#392828] rounded px-3 py-2" />
              <button type="submit" className="bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-2 rounded text-sm font-bold w-full">Listar</button>
            </form>
          </aside>
        </main>
      </div>
    </div>
  );
}