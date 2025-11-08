"use client";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { createSupabaseBrowserClient } from "@/lib/supabase";

const schema = z.object({
  username: z.string().min(3, "Usuário deve ter ao menos 3 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter ao menos 6 caracteres"),
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    try {
      const supabase = createSupabaseBrowserClient();
      console.log("[auth/register] Tentando registro", { email: data.email, username: data.username });
      const { data: signUpData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { username: data.username } }
      });
      if (error) {
        console.error("[auth/register] Erro ao registrar", error);
        const msg = error.message.includes("already registered")
          ? "Email já registrado. Tente fazer login."
          : `Erro ao registrar: ${error.message}`;
        alert(msg);
        return;
      }
      console.log("[auth/register] Registro OK", signUpData);
      alert("Registro realizado! Verifique seu email para confirmar.");
    } catch (e: any) {
      console.error("[auth/register] Falha inesperada", e);
      alert(`Falha inesperada: ${e?.message || e}`);
    }
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="bg-black/40 p-8 rounded-2xl border border-purple-800/30 max-w-md w-full mx-4">
        <h1 className="text-3xl font-bold text-white text-center mb-6">Criar Conta</h1>
        <p className="text-gray-300 text-center mb-8">Registre-se para começar sua jornada ninja</p>
        
        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="block text-purple-300 text-sm font-medium mb-2">Nome de Usuário</label>
            <input 
              type="text" 
              className="w-full px-4 py-3 bg-purple-900/20 border border-purple-700/30 rounded-lg text-white placeholder-purple-400 focus:outline-none focus:border-purple-500 transition-colors"
              placeholder="Digite seu nome de usuário"
              {...register("username")}
            />
            {errors.username && <p className="text-pink-400 text-sm mt-1">{errors.username.message}</p>}
          </div>
          
          <div>
            <label className="block text-purple-300 text-sm font-medium mb-2">Email</label>
            <input 
              type="email" 
              className="w-full px-4 py-3 bg-purple-900/20 border border-purple-700/30 rounded-lg text-white placeholder-purple-400 focus:outline-none focus:border-purple-500 transition-colors"
              placeholder="Digite seu email"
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
            {isSubmitting ? "Registrando..." : "Registrar"}
          </button>
        </form>
        
        <p className="text-center text-gray-400 mt-6">
          Já tem uma conta? 
          <a href="/auth/login" className="text-purple-400 hover:text-purple-300 ml-1">
            Entrar
          </a>
        </p>
      </div>
    </div>
  );
}