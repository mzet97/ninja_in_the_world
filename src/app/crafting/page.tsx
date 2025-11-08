"use client";
import { useState } from 'react';
import Link from 'next/link';

export default function CraftingPage() {
  const [recipeId, setRecipeId] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const craft = async () => {
    setMessage(null);
    try {
      const res = await fetch('/api/crafting/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipeId })
      });
      const json = await res.json();
      if (json.success) {
        setMessage(`Item criado com sucesso: ${json.data.craftedItemId}`);
      } else {
        setMessage(json.error || json.error?.detail || 'Falha ao criar item');
      }
    } catch (e) {
      setMessage('Erro ao criar item');
    }
  };

  return (
    <div className="min-h-screen bg-[#1a1313] text-white">
      <div className="max-w-3xl mx-auto px-4 py-6">
        <header className="flex items-center justify-between border-b border-[#392828] pb-4">
          <h1 className="text-2xl font-bold">Crafting</h1>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-white/70 hover:text-white">Início</Link>
            <Link href="/missions" className="text-white/70 hover:text-white">Missões</Link>
            <Link href="/tournaments" className="text-white/70 hover:text-white">Torneios</Link>
            <Link href="/crafting" className="text-white font-bold">Crafting</Link>
          </nav>
        </header>

        <main className="mt-6">
          {message && (
            <div className="bg-[#271c1c] border border-[#392828] rounded p-3 mb-4">{message}</div>
          )}
          <div className="bg-[#271c1c] border border-[#392828] rounded p-4">
            <label className="block text-sm mb-2">Recipe ID</label>
            <input
              value={recipeId}
              onChange={(e) => setRecipeId(e.target.value)}
              className="w-full bg-[#1f1515] border border-[#392828] rounded p-2 text-white"
              placeholder="UUID de item com atributos.requisitos/result_item_id"
            />
            <button onClick={craft} className="mt-3 bg-[#d41111] hover:bg-[#d41111]/90 px-3 py-2 rounded text-sm font-bold">Criar</button>
          </div>
        </main>
      </div>
    </div>
  );
}