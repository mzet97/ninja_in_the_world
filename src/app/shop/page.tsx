"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface ShopItem {
  id: string;
  nome: string;
  descricao?: string;
  tipo: string;
  raridade: string;
  icon?: string;
  stackable: boolean;
  preco: number;
}

export default function ShopPage() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/shop/buy');
        const json = await res.json();
        if (json.success) {
          setItems(json.data);
        } else {
          setMessage(json.error?.detail || 'Falha ao carregar loja');
        }
      } catch (e) {
        setMessage('Erro ao carregar loja');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const buy = async (item: ShopItem) => {
    setMessage(null);
    try {
      const res = await fetch('/api/shop/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: item.id, quantity: 1 })
      });
      const json = await res.json();
      if (json.success) {
        setMessage(`Comprado: ${item.nome}. Novo saldo: ${json.data.newRyo} Ryo`);
      } else {
        setMessage(json.error?.detail || json.error || 'Falha na compra');
      }
    } catch (e) {
      setMessage('Erro na compra');
    }
  };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">Loja Ninja</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/missions" className="text-white/70 hover:text-white">Missões</Link>
            <Link href="/tournaments" className="text-white/70 hover:text-white">Torneios</Link>
            <Link href="/shop" className="text-white font-bold">Loja</Link>
          </nav>
        </header>

        <main className="mt-6">
          {loading && <div className="text-[#b99d9d]">Carregando itens...</div>}
          {message && (
            <div className="bg-[#271c1c] border border-[#392828] rounded p-3 mb-4">{message}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <div key={item.id} className="bg-[#271c1c] border border-[#392828] rounded p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{item.nome}</p>
                  <span className="text-yellow-400 font-bold">{item.preco} Ryo</span>
                </div>
                <p className="text-sm text-[#b99d9d] mt-2">{item.descricao || 'Sem descrição'}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-[#b99d9d]">{item.tipo} • {item.raridade}</span>
                  <button onClick={() => buy(item)} className="bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-1 rounded text-sm font-bold">Comprar</button>
                </div>
              </div>
            ))}
            {items.length === 0 && !loading && (
              <div className="text-[#b99d9d]">Nenhum item disponível.</div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}