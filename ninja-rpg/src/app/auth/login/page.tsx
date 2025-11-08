"use client";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { useRouter } from "next/navigation";

const schema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter ao menos 6 caracteres"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({ resolver: zodResolver(schema) });
  const router = useRouter();

  async function onSubmit(data: FormData) {
    try {
      const supabase = createSupabaseBrowserClient();
      console.log("[auth/login] Tentando login", { email: data.email });
      const { data: signInData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      if (error) {
        console.error("[auth/login] Erro ao entrar", error);
        const msg =
          error.message === "Invalid login credentials"
            ? "Credenciais inválidas. Verifique email e senha."
            : error.message.includes("Email not confirmed")
            ? "Email não confirmado. Verifique sua caixa de entrada."
            : `Erro ao entrar: ${error.message}`;
        alert(msg);
        return;
      }
      console.log("[auth/login] Login OK", signInData);
      // Após login, verificar se usuário já possui personagem
      try {
        const userId = signInData?.user?.id || signInData?.session?.user?.id;
        if (!userId) {
          console.warn("[auth/login] userId ausente após login, usando fallback 'next'");
          const next = new URLSearchParams(window.location.search).get("next") || "/dashboard";
          router.push(next);
          return;
        }
        // Tentar localizar personagem em diferentes fontes (view e tabelas),
        // pois o schema pode estar em transição entre migrations.
        const tablesToCheck = [
          "v_personagens_completos", // view consolidada
          "characters"               // tabela original
        ];

        let existingCharacter: any = null;
        let lastError: any = null;
        for (const tbl of tablesToCheck) {
          try {
            const { data, error } = await supabase
              .from(tbl as any)
              .select("id, user_id")
              .eq("user_id", userId)
              .limit(1)
              .maybeSingle();
            if (!error && data) {
              existingCharacter = data;
              break;
            }
            if (error) lastError = error;
          } catch (e) {
            lastError = e;
          }
        }

        if (lastError && !existingCharacter) {
          console.warn("[auth/login] consulta de personagem retornou erro", lastError);
        }

        if (existingCharacter) {
          console.log("[auth/login] personagem existente encontrado", existingCharacter);
          router.push("/dashboard");
        } else {
          console.log("[auth/login] nenhum personagem encontrado, redirecionando para criação");
          router.push("/create-character");
        }
      } catch (redirErr) {
        console.error("[auth/login] erro inesperado no redirecionamento pós-login", redirErr);
        const next = new URLSearchParams(window.location.search).get("next") || "/dashboard";
        router.push(next);
      }
    } catch (e: any) {
      console.error("[auth/login] Falha inesperada", e);
      alert(`Falha inesperada: ${e?.message || e}`);
    }
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="bg-black/40 p-8 rounded-2xl border border-purple-800/30 max-w-md w-full mx-4">
        <h1 className="text-3xl font-bold text-white text-center mb-6">Entrar</h1>
        <p className="text-gray-300 text-center mb-8">Acesse sua conta ninja</p>
        
        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="block text-purple-300 text-sm font-medium mb-2">Email</label>
            <input 
              type="email" 
              className="w-full px-4 py-3 bg-purple-900/20 border border-purple-700/30 rounded-lg text-white placeholder-purple-400 focus:outline-none focus:border-purple-500 transition-colors"
              placeholder="Digite seu email (login usa email)"
              {...register("email")}
            />
            {errors.email && <p className="text-pink-400 text-sm mt-1">{errors.email.message}</p>}
          </div>
          
          <div>
            <label className="block text-purple-300 text-sm font-medium mb-2">Senha</label>
            <input 
              type="password" 
              className="w-full px-4 py-3 bg-purple-900/20 border border-purple-700/30 rounded-lg text-white placeholder-purple-400 focus:outline-none focus:border-purple-500 transition-colors"
              placeholder="Digite sua senha"
              {...register("password")}
            />
            {errors.password && <p className="text-pink-400 text-sm mt-1">{errors.password.message}</p>}
          </div>
          
          <button 
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-200 shadow-lg disabled:opacity-60"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Entrando..." : "Entrar"}
          </button>
        </form>
        
        <p className="text-center text-gray-400 mt-6">
          Não tem uma conta? 
          <a href="/auth/register" className="text-purple-400 hover:text-purple-300 ml-1">
            Registrar
          </a>
        </p>
      </div>
    </div>
  );
}