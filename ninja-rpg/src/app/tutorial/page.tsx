export default function TutorialPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold text-white text-center mb-8">
          Tutorial do Ninja RPG
        </h1>
        
        <div className="space-y-8">
          <section className="bg-black/30 p-6 rounded-xl border border-purple-800/30">
            <h2 className="text-2xl font-bold text-purple-400 mb-4">🥷 Crie seu Personagem</h2>
            <p className="text-gray-300 leading-relaxed">
              Comece criando seu ninja único. Escolha sua vila, estilo de luta e habilidades iniciais. 
              Cada escolha afetará sua jornada no mundo ninja.
            </p>
          </section>
          
          <section className="bg-black/30 p-6 rounded-xl border border-purple-800/30">
            <h2 className="text-2xl font-bold text-blue-400 mb-4">⚔️ Sistema de Combate</h2>
            <p className="text-gray-300 leading-relaxed">
              O combate é por turnos com 10 habilidades únicas. Aprenda a combinar ataques, 
              usar efeitos de status e criar combos devastadores.
            </p>
          </section>
          
          <section className="bg-black/30 p-6 rounded-xl border border-purple-800/30">
            <h2 className="text-2xl font-bold text-green-400 mb-4">🤝 Diplomacia e Alianças</h2>
            <p className="text-gray-300 leading-relaxed">
              Forme alianças com outras vilas, negocie tratados e participe de guerras globais. 
              A diplomacia é tão importante quanto o combate.
            </p>
          </section>
          
          <section className="bg-black/30 p-6 rounded-xl border border-purple-800/30">
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">🏆 Ranking e Progressão</h2>
            <p className="text-gray-300 leading-relaxed">
              Suba no ranking global ganhando influência através de vitórias, alianças bem-sucedidas 
              e domínio territorial. Cada ação conta para sua reputação mundial.
            </p>
          </section>
          
          <section className="bg-black/30 p-6 rounded-xl border border-purple-800/30">
            <h2 className="text-2xl font-bold text-red-400 mb-4">🕵️ Sistema de Espionagem</h2>
            <p className="text-gray-300 leading-relaxed">
              Torne-se um ninja espiao e infiltrate-se em vilas inimigas. Obtenha inteligência valiosa, 
              sabote operações e descubra segredos das sombras.
            </p>
          </section>
        </div>
        
        <div className="text-center mt-12">
          <a 
            href="/create-character" 
            className="inline-block px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200 shadow-lg"
          >
            Começar a Jogar Agora
          </a>
        </div>
      </div>
    </div>
  );
}