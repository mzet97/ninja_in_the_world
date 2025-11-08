"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function LogoutPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "signingout" | "done" | "error">("idle");
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    const doLogout = async () => {
      setStatus("signingout");
      try {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase.auth.signOut();
        if (error) {
          setStatus("error");
          setMessage(error.message || "Falha ao sair. Tente novamente.");
        } else {
          setStatus("done");
        }
      } catch (err) {
        setStatus("error");
        setMessage((err as Error)?.message || "Erro inesperado ao sair.");
      } finally {
        // Redireciona para login independentemente, para garantir fluxo
        router.replace("/auth/login");
      }
    };
    doLogout();
  }, [router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-8 text-center max-w-md">
        <h1 className="text-2xl font-bold text-white mb-2">Saindo do jogo...</h1>
        {status === "signingout" && (
          <p className="text-purple-300">Finalizando sua sessão. Aguarde um instante.</p>
        )}
        {status === "error" && (
          <div className="text-red-300">
            <p className="mb-2">Erro ao sair: {message}</p>
            <a href="/auth/login" className="text-purple-300 underline">Ir para Login</a>
          </div>
        )}
        {status === "done" && (
          <p className="text-green-300">Sessão encerrada. Redirecionando para login...</p>
        )}
      </div>
    </div>
  );
}