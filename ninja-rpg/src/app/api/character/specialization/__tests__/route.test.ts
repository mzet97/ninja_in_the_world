import { createSupabaseServerClient } from "@/lib/supabase";
import { POST, GET } from "../route";

// Mock do Supabase
jest.mock("@/lib/supabase", () => ({
  createSupabaseServerClient: jest.fn()
}));

describe("Character Specialization API", () => {
  let mockSupabase: any;

  beforeEach(() => {
    mockSupabase = {
      from: jest.fn()
    };

    (createSupabaseServerClient as any).mockResolvedValue(mockSupabase);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /api/character/specialization", () => {
    it("deve validar characterId obrigatório", async () => {
      const request = new Request("http://localhost:3000/api/character/specialization", {
        method: "POST",
        body: JSON.stringify({
          genjutsu: 5,
          ninjutsu: 5,
          taijutsu: 5,
          shinjutsu: 5
        }),
        headers: { "Content-Type": "application/json" }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("characterId é obrigatório");
    });

    it("deve validar limites individuais dos atributos", async () => {
      const request = new Request("http://localhost:3000/api/character/specialization", {
        method: "POST",
        body: JSON.stringify({
          characterId: "test-id",
          genjutsu: 30,
          ninjutsu: -5,
          taijutsu: 5,
          shinjutsu: 5
        }),
        headers: { "Content-Type": "application/json" }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain("deve estar entre 0 e 25");
    });

    it("deve rejeitar distribuição que excede o limite máximo", async () => {
      // Mock simples para personagem com genjutsu
      const mockCharacterSelect = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ 
          data: { id: "test-id", style: "genjutsu" }, 
          error: null 
        })
      };
      
      mockSupabase.from.mockReturnValue(mockCharacterSelect);

      const request = new Request("http://localhost:3000/api/character/specialization", {
        method: "POST",
        body: JSON.stringify({
          characterId: "test-id",
          genjutsu: 10,
          ninjutsu: 10,
          taijutsu: 10,
          shinjutsu: 10
        }),
        headers: { "Content-Type": "application/json" }
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain("Total de pontos excedido");
      expect(data.maxPoints).toBe(25); // 20 base + 5 bônus
      expect(data.currentPoints).toBe(40); // 10+10+10+10
    });


  });

  describe("GET /api/character/specialization", () => {
    it("deve retornar especializações atuais com cálculos", async () => {
      // Mock para especializações
      const mockSpecializationsSelect = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ 
          data: { genjutsu: 5, ninjutsu: 8, taijutsu: 3, shinjutsu: 4 }, 
          error: null 
        })
      };
      
      // Mock para estilo do personagem
      const mockCharacterSelect = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ 
          data: { style: "shinjutsu" }, 
          error: null 
        })
      };

      // Configurar mock para retornar diferentes valores baseado na tabela
      mockSupabase.from.mockImplementation((table: string) => {
        if (table === "estatisticas_ninja") return mockSpecializationsSelect;
        if (table === "characters") return mockCharacterSelect;
        return { eq: jest.fn().mockReturnThis() };
      });

      const request = new Request("http://localhost:3000/api/character/specialization?characterId=test-id");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.specializations).toEqual({
        genjutsu: 5,
        ninjutsu: 8,
        taijutsu: 3,
        shinjutsu: 4
      });
      expect(data.maxPoints).toBe(25); // 20 base + 5 bônus
      expect(data.currentPoints).toBe(20); // 5+8+3+4
      expect(data.bonus).toBe(5);
      expect(data.remainingPoints).toBe(5); // 25-20
    });

    it("deve retornar erro quando characterId não for fornecido", async () => {
      const request = new Request("http://localhost:3000/api/character/specialization");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("characterId é obrigatório");
    });
  });
});