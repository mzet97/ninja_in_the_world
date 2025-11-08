import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  try {
    const { characterId, genjutsu, ninjutsu, taijutsu, shinjutsu } = await request.json();

    if (!characterId) {
      return NextResponse.json(
        { error: "characterId é obrigatório" },
        { status: 400 }
      );
    }

    // Validar valores individuais
    const values = { genjutsu, ninjutsu, taijutsu, shinjutsu };
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && (value < 0 || value > 25)) {
        return NextResponse.json(
          { error: `${key} deve estar entre 0 e 25` },
          { status: 400 }
        );
      }
    }

    const supabase = await createSupabaseServerClient();

    // Obter informações do personagem para calcular bônus
    const { data: character, error: charError } = await supabase
      .from("characters")
      .select("id, style")
      .eq("id", characterId)
      .single();

    if (charError || !character) {
      return NextResponse.json(
        { error: "Personagem não encontrado" },
        { status: 404 }
      );
    }

    // Calcular bônus baseado no estilo principal
    const styleKey = (character?.style || "").toLowerCase();
    const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(styleKey) ? 5 : 0;
    const maxPoints = 20 + bonus;

    // Calcular total de pontos
    const totalPoints = (genjutsu || 0) + (ninjutsu || 0) + (taijutsu || 0) + (shinjutsu || 0);

    if (totalPoints > maxPoints) {
      return NextResponse.json(
        { 
          error: `Total de pontos excedido. Máximo permitido: ${maxPoints} pontos (20 base + ${bonus} bônus)`,
          maxPoints,
          currentPoints: totalPoints
        },
        { status: 400 }
      );
    }

    // Atualizar especializações
    const { error: updateError } = await supabase
      .from("estatisticas_ninja")
      .update({
        genjutsu: genjutsu || 0,
        ninjutsu: ninjutsu || 0,
        taijutsu: taijutsu || 0,
        shinjutsu: shinjutsu || 0,
        updated_at: new Date().toISOString()
      })
      .eq("ninja_id", characterId);

    if (updateError) {
      console.error("Erro ao atualizar especializações:", updateError);
      return NextResponse.json(
        { error: "Erro ao salvar especializações" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Especializações atualizadas com sucesso",
      maxPoints,
      currentPoints: totalPoints,
      bonus
    });

  } catch (error) {
    console.error("Erro na API de especialização:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const characterId = searchParams.get("characterId");

    if (!characterId) {
      return NextResponse.json(
        { error: "characterId é obrigatório" },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    // Obter especializações atuais
    const { data, error } = await supabase
      .from("estatisticas_ninja")
      .select("genjutsu, ninjutsu, taijutsu, shinjutsu")
      .eq("ninja_id", characterId)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Especializações não encontradas" },
        { status: 404 }
      );
    }

    // Obter estilo do personagem para calcular bônus
    const { data: character } = await supabase
      .from("characters")
      .select("style")
      .eq("id", characterId)
      .single();

    const styleKey = (character?.style || "").toLowerCase();
    const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(styleKey) ? 5 : 0;
    const maxPoints = 20 + bonus;
    const currentPoints = (data.genjutsu || 0) + (data.ninjutsu || 0) + (data.taijutsu || 0) + (data.shinjutsu || 0);

    return NextResponse.json({
      specializations: data,
      maxPoints,
      currentPoints,
      bonus,
      remainingPoints: maxPoints - currentPoints
    });

  } catch (error) {
    console.error("Erro ao obter especializações:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}