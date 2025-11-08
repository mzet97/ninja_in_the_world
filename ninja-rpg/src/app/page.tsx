"use client";
import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Sword, Map, Users, Eye, Calendar, ArrowRight, Twitter, Instagram, Youtube } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [checked, setChecked] = React.useState(false);

  const handleNavigation = (path: string) => {
    router.push(path);
  };

  // Redirecionar para dashboard se autenticado
  React.useEffect(() => {
    (async () => {
      try {
        const supabase = (await import("@/lib/supabase")).createSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user?.id) {
          router.replace('/dashboard');
          return;
        }
      } catch (err) {
        console.warn('[root] sessão não disponível', err);
      } finally {
        setChecked(true);
      }
    })();
  }, [router]);

  return (
    checked && (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black">
      {/* Header Navigation */}
      <nav className="border-b border-gray-800 bg-black/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <Link href="/" className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                <Sword className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white">
                Shinobi Legends
              </h1>
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <Link href="#recursos" className="text-white hover:text-orange-400 transition-colors">
                Recursos
              </Link>
              <Link href="#historia" className="text-white hover:text-orange-400 transition-colors">
                História
              </Link>
              <Link href="#midia" className="text-white hover:text-orange-400 transition-colors">
                Mídia
              </Link>
            </div>
            <button 
              onClick={() => handleNavigation('/auth/login')}
              className="px-6 py-2 bg-transparent border border-gray-600 text-white rounded-lg hover:bg-gray-800 hover:border-orange-400 transition-all duration-200"
            >
              Login
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-32">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-900/20 to-red-900/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-6xl md:text-7xl font-bold text-white mb-6">
            Forje Sua Lenda Ninja
          </h1>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
            Mergulhe em um mundo épico de batalhas, jutsu e mistérios. O caminho do shinobi começa agora.
          </p>
          <button 
            onClick={() => handleNavigation('/create-character')}
            className="px-10 py-4 bg-orange-500 text-white rounded-xl font-bold text-lg hover:bg-orange-600 transition-all duration-200 shadow-xl hover:shadow-orange-500/25"
          >
            Jogue Agora
          </button>
        </div>
      </section>

      {/* Features Section */}
      <section id="recursos" className="py-20 bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Descubra um Mundo de Segredos
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Domine habilidades únicas, explore vastos territórios e lute para se tornar o ninja mais forte.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Character Creation */}
            <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 hover:border-orange-500 transition-all duration-300">
              <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center mb-4">
                <User className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Criação de Personagem</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Personalize seu shinobi com habilidades únicas e sistema de progressão detalhado.
              </p>
            </div>

            {/* Strategic Battles */}
            <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 hover:border-orange-500 transition-all duration-300">
              <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center mb-4">
                <Sword className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Batalhas Estratégicas</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Combinações de jutsu e decisões táticas que definem o resultado de cada combate.
              </p>
            </div>

            {/* World Exploration */}
            <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 hover:border-orange-500 transition-all duration-300">
              <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center mb-4">
                <Map className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Mundo para Explorar</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Explore vilarejos, regiões místicas e descubra segredos escondidos pelo mundo ninja.
              </p>
            </div>

            {/* Clan System */}
            <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 hover:border-orange-500 transition-all duration-300">
              <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Sistema de Clãs</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Crie ou junte-se a clãs, participe de missões coletivas e conquiste territórios.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* News Section */}
      <section className="py-20 bg-black/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-white mb-12">
            Últimas do Mundo Ninja
          </h2>
          
          <div className="grid md:grid-cols-3 gap-6">
            {/* News Card 1 */}
            <div className="bg-gray-800/50 rounded-xl overflow-hidden border border-gray-700 hover:border-orange-500 transition-all duration-300">
              <div className="h-48 bg-gradient-to-br from-orange-900/30 to-red-900/30 flex items-center justify-center">
                <div className="text-orange-400">
                  <Calendar className="w-16 h-16" />
                </div>
              </div>
              <div className="p-6">
                <p className="text-orange-400 text-sm mb-2">20 de julho, 2024</p>
                <h3 className="text-xl font-bold text-white mb-3">Notas do Patch 1.5 Liberadas</h3>
                <p className="text-gray-400 text-sm mb-4 leading-relaxed">
                  Correções de bugs, melhorias de equilíbrio e novos recursos. Confira todos os detalhes nas notas oficiais.
                </p>
                <Link href="#" className="text-orange-400 hover:text-orange-300 text-sm font-medium inline-flex items-center">
                  Leia Mais
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>

            {/* News Card 2 */}
            <div className="bg-gray-800/50 rounded-xl overflow-hidden border border-gray-700 hover:border-orange-500 transition-all duration-300">
              <div className="h-48 bg-gradient-to-br from-purple-900/30 to-blue-900/30 flex items-center justify-center">
                <div className="text-purple-400">
                  <Eye className="w-16 h-16" />
                </div>
              </div>
              <div className="p-6">
                <p className="text-orange-400 text-sm mb-2">15 de julho, 2024</p>
                <h3 className="text-xl font-bold text-white mb-3">Novo Evento Sazonal: Festival das Sombras</h3>
                <p className="text-gray-400 text-sm mb-4 leading-relaxed">
                  Desafios exclusivos, recompensas temáticas e história especial. Participe desta celebração única.
                </p>
                <Link href="#" className="text-orange-400 hover:text-orange-300 text-sm font-medium inline-flex items-center">
                  Saiba Mais
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>

            {/* News Card 3 */}
            <div className="bg-gray-800/50 rounded-xl overflow-hidden border border-gray-700 hover:border-orange-500 transition-all duration-300">
              <div className="h-48 bg-gradient-to-br from-red-900/30 to-yellow-900/30 flex items-center justify-center">
                <div className="text-red-400">
                  <Users className="w-16 h-16" />
                </div>
              </div>
              <div className="p-6">
                <p className="text-orange-400 text-sm mb-2">10 de julho, 2024</p>
                <h3 className="text-xl font-bold text-white mb-3">Destaque da Comunidade: Clã Akatsuki</h3>
                <p className="text-gray-400 text-sm mb-4 leading-relaxed">
                  Conheça a história e conquistas do clã mais proeminente da comunidade.
                </p>
                <Link href="#" className="text-orange-400 hover:text-orange-300 text-sm font-medium inline-flex items-center">
                  Ver Detalhes
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Media Gallery Section */}
      <section id="midia" className="py-20 bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">
              Veja o Jogo em Ação
            </h2>
          </div>
          
          {/* Main Media Display */}
          <div className="mb-8">
            <div className="aspect-video bg-gradient-to-br from-orange-900/20 to-red-900/20 rounded-xl border border-gray-700 flex items-center justify-center">
              <div className="text-center text-gray-400">
                <div className="w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center mb-4 mx-auto">
                  <Sword className="w-10 h-10 text-orange-400" />
                </div>
                <p className="text-lg">Gameplay Preview</p>
                <p className="text-sm">Assista ao trailer oficial</p>
              </div>
            </div>
          </div>
          
          {/* Thumbnail Gallery */}
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="aspect-video bg-gradient-to-br from-gray-800 to-gray-700 rounded-lg border border-gray-600 hover:border-orange-500 transition-all duration-300 cursor-pointer flex items-center justify-center">
                <div className="w-8 h-8 bg-orange-500/30 rounded flex items-center justify-center">
                  <Eye className="w-4 h-4 text-orange-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 bg-black border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            {/* Brand */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                  <Sword className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white">Shinobi Legends</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">
                © 2024 Shinobi Legends. Todos os direitos reservados.
              </p>
              <div className="flex space-x-4">
                <Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">
                  <Twitter className="w-5 h-5" />
                </Link>
                <Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">
                  <Instagram className="w-5 h-5" />
                </Link>
                <Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">
                  <Youtube className="w-5 h-5" />
                </Link>
              </div>
            </div>

            {/* Community */}
            <div>
              <h4 className="text-white font-semibold mb-4">COMUNIDADE</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">Fórum</Link></li>
                <li><Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">Discord</Link></li>
                <li><Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">Wiki</Link></li>
              </ul>
            </div>

            {/* Information */}
            <div>
              <h4 className="text-white font-semibold mb-4">INFORMAÇÕES</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">Suporte</Link></li>
                <li><Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">Termos de Serviço</Link></li>
                <li><Link href="#" className="text-gray-400 hover:text-orange-400 transition-colors">Política de Privacidade</Link></li>
              </ul>
            </div>

            {/* Social Media */}
            <div>
              <h4 className="text-white font-semibold mb-4">REDES SOCIAIS</h4>
              <div className="flex space-x-3">
                <Link href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center text-gray-400 hover:bg-orange-500 hover:text-white transition-all duration-200">
                  <Twitter className="w-5 h-5" />
                </Link>
                <Link href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center text-gray-400 hover:bg-orange-500 hover:text-white transition-all duration-200">
                  <Instagram className="w-5 h-5" />
                </Link>
                <Link href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center text-gray-400 hover:bg-orange-500 hover:text-white transition-all duration-200">
                  <Youtube className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>)
  );
}
