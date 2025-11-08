"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import SpecializationPoints, { SpecializationPoints as SpecializationPointsType } from "@/components/SpecializationPoints";
import { ChevronDown } from "lucide-react";

export default function CreateCharacterPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [villages, setVillages] = useState<Array<{ id: number; nome: string }>>([]);
  const [styles, setStyles] = useState<Array<{ id: number; nome: string }>>([]);
  const [elements, setElements] = useState<Array<{ id: number; nome: string }>>([]);
  const [villageId, setVillageId] = useState<number | null>(null);
  const [styleId, setStyleId] = useState<number | null>(null);
  const [elementId, setElementId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [specializationPoints, setSpecializationPoints] = useState<SpecializationPointsType>({
    genjutsu: 0,
    ninjutsu: 0,
    taijutsu: 0,
    shinjutsu: 0
  });

  // Village logos mapping
  const villageLogos: Record<string, string> = {
    "Vila da Folha": "https://lh3.googleusercontent.com/aida-public/AB6AXuABZVw7IpX4nQIv15qe6ki8aMUrsCkoKlVLqS_zl45PJSWyjb71W_m0BjOnFbB3KOb7wNP5jwfXdjCjni-_Ut6YB2RnfnYHX_Drh4MVqPy66ZuDg5kMTro2u0MVTIgUCRgc76wFFvs9ounqfkiOviAsscnvEvygGdw-rZ5XGGoqu7qD-MjBApoKqBqy94kiRosNgZX3N_mbS20bdkOgFvspUNy9kWT7alBWD3x5A5cX539h5Iy-0oX4q7WXujGPCuJeo9stEXeqxNw",
    "Vila da Areia": "https://lh3.googleusercontent.com/aida-public/AB6AXuBgIXDlpeRa6UD1EDZ68Z4jG07ndevWlhJgZ32zdYN3Kng0OhlIX_-sUp0b7GC9Dy29jTR4RdcWK_XfQwsoPTh2vDDYiwkTopbD4g4TPht-c7vW9Eos_w-gNgTbTVfuUall1xcpxwwRCwSq2kJAc9ZD19FWfHGlOc6TvZ78r7_ZrSDOZPYTUW2oTdsNDZWWXGxTh7GCfR2TzgMDHXJwUQwymkmmEcXyiU-hNL7MxAXrrsIeUaFlo3Kjpz53d6WVlG1NZwPOooBDg9E",
    "Vila da Névoa": "https://lh3.googleusercontent.com/aida-public/AB6AXuC0mTqpGooaHjnGP8mLBP0dmp6CUqoLT9Ikk4skZ2ebgVW4INVHdOXIqoHJjIGJxH6XfeZy4vRS0eB5fWbMJohO4h5QK9za_Iw06MWynS1ChJ5LAHbvquRW0Z-ZKODVQiH6ABlZJ-g4vAeBHmyCAqDvSCbGpNY1EC3gaatsOh1BAY3YpIjOOUQwkUSJzaAaHh-cO18jED8ggrXD-A37vmTMNzsVUV81-cNS5LpY57b5GD03AIj37l-eGmCvnGX4eiKDve3l6AwOYhI",
    "Vila da Pedra": "https://lh3.googleusercontent.com/aida-public/AB6AXuBemzSf4RCq9tNDGO6RfZDwgIMDsQzIKdHobqoAnABCa1CcD5MnpT0gM7En8ZO5rFZo0cvAIzIEW2nGOFgTPEWHKEnHxNd1WWIsyKxiBIzmHZm4NKCq_8zFSEpv7DfMkatCRIt8DVyGoGG1mBUj4WCTw-3Bt6gg-GNe59eC1qxACGfIiMh7HP2kUcOxJHFrybkVnXUk5_b-1WwELtirvY4S_tQEjyBjkcDUgwHJYJFni2guKbUxKsgbn7amQTOPU5d7gxXIYK4a8xs",
    "Vila da Nuvem": "https://lh3.googleusercontent.com/aida-public/AB6AXuC4K4HuhBCoGGG2WZD-ncb4dX03osBu6QTlS78WqjBB0i9HwWJsrvQArMi-eYpkeBBA925jiSv7xh937NGg-AM7J2VucOfqgJLMDxNm4-H9dKdqAPtmHtJ3VfyH_AYbeVT5lWcEUeqXwddCnaEsHvcZLqmN3_hA7DRIrbC87Van4MtosHCA70LurFRYNNl2tSmEdgnenCqtHjWLJOqhQn3iibi-ew1NbmX9R87dm_mpMVgmkwcJVPb7c9a-ew2gFqIpEGuJqHHBarw",
    "Vila do Som": "https://lh3.googleusercontent.com/aida-public/AB6AXuAzzmtrVbu6Jt1Z_aXjzjWcJuidlITqe6Rnfazese7JJvsiwok8KDzKwm-4hQ3v-pBvraMTS31WVqmxkeV31IO0iJb4f7ybGwKGdEyJc0TszFC8jTp9LRbPmOVsfGcVgN_eP_BJp-AtwB5ugspr-jfu1x2iJPZYbHjTJcD0Ocy5waxGOqRATao0smZ-Ydc7_EM8DOyMwvze8_U6B5FYIgbxTDu1VS8IgbuqtwGqtOMF8tVX7JzLAhdXXIz07rjpKw3kRXgaGXNmBHs"
  };

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) {
        console.error("[create-character] erro ao obter sessão", error);
      }
      if (!data?.session) {
        router.replace("/auth/login?next=/create-character");
        return;
      }
      try {
        const [villagesRes, stylesRes, elementsRes] = await Promise.all([
          supabase.from("village").select("id, nome").order("nome", { ascending: true }),
          supabase.from("style").select("id, nome").order("nome", { ascending: true }),
          supabase.from("element").select("id, nome").order("nome", { ascending: true }),
        ]);

        if (villagesRes.error) {
          console.error("[create-character] erro ao carregar vilas", villagesRes.error);
        } else {
          setVillages(villagesRes.data || []);
        }

        if (stylesRes.error) {
          console.error("[create-character] erro ao carregar estilos", stylesRes.error);
        } else {
          setStyles(stylesRes.data || []);
        }

        if (elementsRes.error) {
          console.error("[create-character] erro ao carregar elementos", elementsRes.error);
        } else {
          setElements(elementsRes.data || []);
        }
      } catch (loadErr) {
        console.error("[create-character] falha ao carregar opções", loadErr);
      }
      setReady(true);
    });
  }, [router]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const elementoParam = params.get("elemento");
      if (elementoParam && elements.length > 0) {
        const match = elements.find((e) => e.nome.toLowerCase().includes(elementoParam));
        if (match) setElementId(match.id);
      }
    } catch {}
  }, [elements]);

  if (!ready) {
    return (
      <div className="min-h-screen bg-forest-bg bg-cover bg-center bg-no-repeat">
        <div className="relative flex min-h-screen w-full flex-col bg-ninja-charcoal/80 text-ninja-parchment backdrop-blur-sm overflow-x-hidden">
          <div className="layout-container flex h-full grow flex-col">
            <div className="flex items-center justify-center h-full">
              <div className="text-ninja-parchment">Verificando sessão...</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  async function handleSubmit() {
    setErrorMsg(null);
    if (name.trim().length < 3) {
      setErrorMsg("Nome deve ter ao menos 3 caracteres.");
      return;
    }
    if (!villageId) {
      setErrorMsg("Selecione uma vila.");
      return;
    }
    if (!styleId) {
      setErrorMsg("Selecione um estilo de luta.");
      return;
    }
    if (!elementId) {
      setErrorMsg("Selecione um elemento.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    setIsSubmitting(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      if (!userId) {
        setErrorMsg("Sessão inválida. Faça login novamente.");
        router.replace("/auth/login?next=/create-character");
        return;
      }
      const { data: rpcData, error: rpcError } = await supabase.rpc("criar_personagem_completo", {
        p_user_id: userId,
        p_name: name,
        p_village_id: villageId,
        p_style_id: styleId,
        p_element_id: elementId,
      });
      if (rpcError) {
        console.error("[create-character] erro ao criar personagem", rpcError);
        const msg = rpcError.message || "Falha ao criar personagem.";
        setErrorMsg(msg);
        return;
      }
      const result = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      if (!result?.sucesso) {
        setErrorMsg(result?.mensagem || "Falha ao criar personagem.");
        return;
      }
      // Persistir especializações (genjutsu/ninjutsu/taijutsu/shinjutsu) após criar o personagem
      const characterId = result?.personagem_id;
      if (!characterId) {
        setErrorMsg("Falha ao obter ID do personagem recém-criado.");
        return;
      }

      // Disparar gravação de especializações em background (não bloquear navegação)
      void (async () => {
        try {
          const resp = await fetch("/api/character/specialization", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              characterId,
              genjutsu: specializationPoints.genjutsu,
              ninjutsu: specializationPoints.ninjutsu,
              taijutsu: specializationPoints.taijutsu,
              shinjutsu: specializationPoints.shinjutsu,
            }),
          });
          if (!resp.ok) {
            const info = await resp.json().catch(() => ({}));
            console.warn("[create-character] falha ao salvar especializações", info);
          }
        } catch (specErr) {
          console.warn("[create-character] erro inesperado ao salvar especializações", specErr);
        }
      })();

      // Garantir navegação após criação bem-sucedida
      router.replace("/dashboard");
      return;
    } catch (err: any) {
      console.error("[create-character] falha inesperada", err);
      setErrorMsg(err?.message || String(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectedVillage = villages.find(v => v.id === villageId);

  return (
    <div className="min-h-screen bg-forest-bg bg-cover bg-center bg-no-repeat">
      <div className="relative flex min-h-screen w-full flex-col bg-ninja-charcoal/80 text-ninja-parchment backdrop-blur-sm dark group/design-root overflow-x-hidden">
        <div className="layout-container flex h-full grow flex-col">
          <header className="flex-shrink-0 p-4">
            <h1 className="text-ninja-parchment tracking-light text-[32px] font-bold leading-tight text-center">
              Criação de Personagem
            </h1>
          </header>

          <main className="flex-1 px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            {/* Coluna Esquerda: Personalização */}
            <aside className="lg:col-span-1 flex flex-col gap-4 bg-ninja-brown/50 border border-ninja-slate rounded-lg p-4">
              <label className="flex flex-col w-full">
                <p className="text-ninja-parchment text-base font-medium leading-normal pb-2">
                  Nome do Personagem
                </p>
                <input 
                  className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-ninja-parchment focus:outline-0 focus:ring-2 focus:ring-ninja-moonlight border border-ninja-slate bg-ninja-charcoal focus:border-ninja-moonlight h-12 placeholder:text-ninja-slate/80 p-3 text-base font-normal leading-normal"
                  placeholder="Digite o nome do seu ninja"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <div className="flex flex-col gap-2">
                <details className="flex flex-col rounded-lg bg-ninja-charcoal/60 px-4 py-2 group" open>
                  <summary className="flex cursor-pointer items-center justify-between gap-6 py-2" title="Expandir/Recolher Aparência" aria-label="Expandir Aparência">
                    <p className="text-ninja-parchment text-sm font-medium leading-normal">Aparência</p>
                    <ChevronDown className="w-5 h-5 text-ninja-parchment group-open:rotate-180 transition-transform" aria-hidden="true" />
                  </summary>
                  <div className="py-2 flex flex-col gap-3">
                    <p className="text-ninja-slate text-sm font-normal leading-normal">
                      Sliders, seletores e paletas de cores para customização detalhada do personagem.
                    </p>
                  </div>
                </details>

                <details className="flex flex-col rounded-lg bg-ninja-charcoal/60 px-4 py-2 group">
                  <summary className="flex cursor-pointer items-center justify-between gap-6 py-2" title="Expandir/Recolher Roupas" aria-label="Expandir Roupas">
                    <p className="text-ninja-parchment text-sm font-medium leading-normal">Roupas</p>
                    <ChevronDown className="w-5 h-5 text-ninja-parchment group-open:rotate-180 transition-transform" aria-hidden="true" />
                  </summary>
                  <div className="py-2">
                    <p className="text-ninja-slate text-sm font-normal leading-normal">
                      Escolha a vestimenta inicial do seu ninja.
                    </p>
                  </div>
                </details>

                <details className="flex flex-col rounded-lg bg-ninja-charcoal/60 px-4 py-2 group">
                  <summary className="flex cursor-pointer items-center justify-between gap-6 py-2" title="Expandir/Recolher Acessórios" aria-label="Expandir Acessórios">
                    <p className="text-ninja-parchment text-sm font-medium leading-normal">Acessórios</p>
                    <ChevronDown className="w-5 h-5 text-ninja-parchment group-open:rotate-180 transition-transform" aria-hidden="true" />
                  </summary>
                  <div className="py-2">
                    <p className="text-ninja-slate text-sm font-normal leading-normal">
                      Adicione bandanas, máscaras e outros itens.
                    </p>
                  </div>
                </details>
              </div>
            </aside>

            {/* Coluna Central: Visualizador 3D */}
            <section className="lg:col-span-2 h-[60vh] lg:h-auto flex flex-col items-center justify-center bg-ninja-charcoal/30 border border-ninja-slate rounded-lg relative p-4">
              <div className="w-full h-full flex items-center justify-center">
                <img 
                  alt="Visualização 3D do personagem ninja em uma pose de prontidão" 
                  className="max-h-full object-contain drop-shadow-2xl" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuD5ZOq_s3Rd2JFCgrmyAnCgH5GG771m3PynoWN5RXpxCgh_GLoOijKKBSkJ7vZiVo67wb1r1coB-wJIBLWT28P-9YAGXDJg6sD7Ho9s6UsoST8FYU8agQ4w8qso4NPCANV682R8VOvITJx_1jdhxkJdefWOM30C8SQjO01NZG239cIKr72dL5G5LNuMlgrCi-vHTLRY8g4lTySv0uGA5GYD4pfIU4k0NJ-w79trufjKcYCGildvmWr-YLucxSqegW6Xkv5RHdwzTAs"
                />
              </div>
              {/* Controles 3D removidos conforme solicitado */}
            </section>

            {/* Coluna Direita: Afiliação */}
            <aside className="lg:col-span-1 flex flex-col gap-4 bg-ninja-brown/50 border border-ninja-slate rounded-lg p-4">
              <h2 className="text-ninja-parchment text-[22px] font-bold leading-tight tracking-[-0.015em] text-left">
                Afiliação da Vila
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {villages.slice(0,6).map((village) => (
                  <div key={village.id} className="flex flex-col gap-3">
                    <div 
                      className={`w-full bg-center bg-no-repeat aspect-square bg-cover rounded-lg bg-ninja-charcoal/60 p-2 border-2 cursor-pointer transition-all ${
                        villageId === village.id 
                          ? 'border-ninja-moonlight ring-2 ring-ninja-moonlight' 
                          : 'border-transparent hover:border-ninja-moonlight'
                      }`}
                      onClick={() => setVillageId(village.id)}
                    >
                      <img 
                        className="object-contain w-full h-full invert opacity-90" 
                        alt={`Símbolo da ${village.nome}`}
                        src={villageLogos[village.nome] || "https://lh3.googleusercontent.com/aida-public/AB6AXuABZVw7IpX4nQIv15qe6ki8aMUrsCkoKlVLqS_zl45PJSWyjb71W_m0BjOnFbB3KOb7wNP5jwfXdjCjni-_Ut6YB2RnfnYHX_Drh4MVqPy66ZuDg5kMTro2u0MVTIgUCRgc76wFFvs9ounqfkiOviAsscnvEvygGdw-rZ5XGGoqu7qD-MjBApoKqBqy94kiRosNgZX3N_mbS20bdkOgFvspUNy9kWT7alBWD3x5A5cX539h5Iy-0oX4q7WXujGPCuJeo9stEXeqxNw"}
                      />
                    </div>
                  </div>
                ))}
              </div>
              
              {selectedVillage && (
                <div className="flex flex-col mt-2">
                  <h3 className="text-lg font-bold text-ninja-parchment">{selectedVillage.nome}</h3>
                  <p className="text-ninja-slate text-sm font-normal leading-relaxed">
                    {selectedVillage.nome === "Vila da Folha" 
                      ? "Conhecida por produzir alguns dos ninjas mais poderosos, a Vila da Folha valoriza o trabalho em equipe e a Vontade do Fogo."
                      : `Informações sobre ${selectedVillage.nome}.`
                    }
                  </p>
                </div>
              )}

              {/* Elemento Principal */}
              <div className="mt-4">
                <label className="block text-ninja-parchment text-sm font-medium mb-2">
                  Elemento Principal
                </label>
                <select
                  className="w-full px-3 py-2 bg-ninja-charcoal/60 border border-ninja-slate rounded-lg text-ninja-parchment focus:outline-none focus:ring-2 focus:ring-ninja-moonlight"
                  value={elementId ?? ""}
                  onChange={(e) => setElementId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="" className="bg-ninja-charcoal">Selecione um elemento...</option>
                  {elements.map((el) => (
                    <option key={el.id} value={el.id} className="bg-ninja-charcoal">{el.nome}</option>
                  ))}
                </select>
              </div>

              {/* Estilo de Luta */}
              <div className="mt-4">
                <label className="block text-ninja-parchment text-sm font-medium mb-2">
                  Estilo de Luta
                </label>
                <select
                  className="w-full px-3 py-2 bg-ninja-charcoal/60 border border-ninja-slate rounded-lg text-ninja-parchment focus:outline-none focus:ring-2 focus:ring-ninja-moonlight"
                  value={styleId ?? ""}
                  onChange={(e) => setStyleId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="" className="bg-ninja-charcoal">Selecione um estilo...</option>
                  {styles.map((s) => (
                    <option key={s.id} value={s.id} className="bg-ninja-charcoal">{s.nome}</option>
                  ))}
                </select>
              </div>
            </aside>
          </main>

          {/* Seção Inferior: Atributos e Ações */}
          <footer className="mt-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 lg:grid-cols-4 gap-6 items-center bg-ninja-brown/50 border-t border-ninja-slate">
            {/* Atributos */}
            <div className="lg:col-span-3 flex flex-col md:flex-row gap-6 items-center">
              <SpecializationPoints 
                initialStyle={styles.find(s => s.id === styleId)?.nome.toLowerCase() || ""}
                onPointsChange={setSpecializationPoints}
              />
            </div>

            {/* Ações */}
            <div className="lg:col-span-1 flex items-center justify-center lg:justify-end gap-2">
              {errorMsg && (
                <div className="text-ninja-crimson text-sm mr-4">{errorMsg}</div>
              )}
              <button 
                type="button"
                className="px-4 py-2 rounded-lg text-sm font-bold text-ninja-parchment bg-ninja-slate/80 hover:bg-ninja-slate transition-colors"
              >
                Aleatório
              </button>
              <button 
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-6 py-3 rounded-lg text-base font-bold text-ninja-parchment bg-ninja-crimson hover:bg-opacity-80 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Criando..." : "Confirmar"}
              </button>
            </div>
          </footer>
          {/* Badge N */}
          <div className="fixed bottom-6 left-6 w-8 h-8 rounded-full bg-ninja-charcoal/80 border border-ninja-slate text-ninja-parchment flex items-center justify-center shadow-md">
            N
          </div>
        </div>
      </div>
    </div>
  );
}