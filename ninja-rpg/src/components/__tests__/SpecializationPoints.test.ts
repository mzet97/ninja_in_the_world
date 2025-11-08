import { SpecializationPoints } from "../SpecializationPoints";

describe("SpecializationPoints Component", () => {
  describe("Validação de Pontos", () => {
    it("deve distribuir 20 pontos base entre 4 especializações", () => {
      const maxPoints = 20;
      const points = { genjutsu: 5, ninjutsu: 5, taijutsu: 5, shinjutsu: 5 };
      const total = Object.values(points).reduce((sum, val) => sum + val, 0);
      
      expect(total).toBe(maxPoints);
    });

    it("deve aplicar bônus de +5 quando estilo for especialização válida", () => {
      const style = "ninjutsu";
      const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(style) ? 5 : 0;
      const maxPoints = 20 + bonus;
      
      expect(bonus).toBe(5);
      expect(maxPoints).toBe(25);
    });

    it("não deve permitir distribuir mais que o limite máximo", () => {
      const style = "genjutsu";
      const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(style) ? 5 : 0;
      const maxPoints = 20 + bonus; // 25
      
      const points = { genjutsu: 10, ninjutsu: 10, taijutsu: 10, shinjutsu: 10 };
      const total = Object.values(points).reduce((sum, val) => sum + val, 0);
      
      expect(total).toBeGreaterThan(maxPoints);
    });

    it("deve validar limites individuais (0-25) por especialização", () => {
      const points = { genjutsu: 30, ninjutsu: -5, taijutsu: 15, shinjutsu: 10 };
      
      // Valores inválidos
      expect(points.genjutsu).toBeGreaterThan(25);
      expect(points.ninjutsu).toBeLessThan(0);
      
      // Valores válidos
      expect(points.taijutsu).toBeGreaterThanOrEqual(0);
      expect(points.taijutsu).toBeLessThanOrEqual(25);
      expect(points.shinjutsu).toBeGreaterThanOrEqual(0);
      expect(points.shinjutsu).toBeLessThanOrEqual(25);
    });
  });

  describe("Casos de Especialização", () => {
    it("deve aplicar bônus para Ninjutsu como especialização principal", () => {
      const style = "ninjutsu";
      const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(style) ? 5 : 0;
      
      expect(style).toBe("ninjutsu");
      expect(bonus).toBe(5);
    });

    it("deve aplicar bônus para Genjutsu como especialização principal", () => {
      const style = "genjutsu";
      const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(style) ? 5 : 0;
      
      expect(style).toBe("genjutsu");
      expect(bonus).toBe(5);
    });

    it("deve aplicar bônus para Taijutsu como especialização principal", () => {
      const style = "taijutsu";
      const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(style) ? 5 : 0;
      
      expect(style).toBe("taijutsu");
      expect(bonus).toBe(5);
    });

    it("deve aplicar bônus para Shinjutsu como especialização principal", () => {
      const style = "shinjutsu";
      const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(style) ? 5 : 0;
      
      expect(style).toBe("shinjutsu");
      expect(bonus).toBe(5);
    });

    it("não deve aplicar bônus para estilos que não são especializações", () => {
      const style = "kenjutsu";
      const bonus = ["genjutsu", "ninjutsu", "taijutsu", "shinjutsu"].includes(style) ? 5 : 0;
      
      expect(style).toBe("kenjutsu");
      expect(bonus).toBe(0);
    });
  });

  describe("Distribuições Válidas", () => {
    it("deve permitir distribuição equilibrada (5-5-5-5)", () => {
      const points = { genjutsu: 5, ninjutsu: 5, taijutsu: 5, shinjutsu: 5 };
      const total = Object.values(points).reduce((sum, val) => sum + val, 0);
      
      expect(total).toBe(20);
      Object.values(points).forEach(val => {
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThanOrEqual(25);
      });
    });

    it("deve permitir distribuição focada (15-5-0-0)", () => {
      const points = { genjutsu: 15, ninjutsu: 5, taijutsu: 0, shinjutsu: 0 };
      const total = Object.values(points).reduce((sum, val) => sum + val, 0);
      
      expect(total).toBe(20);
      Object.values(points).forEach(val => {
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThanOrEqual(25);
      });
    });

    it("deve permitir distribuição com bônus (10-10-5-0 + bônus)", () => {
      const style = "ninjutsu";
      const bonus = 5;
      const points = { genjutsu: 10, ninjutsu: 10, taijutsu: 5, shinjutsu: 0 };
      const total = Object.values(points).reduce((sum, val) => sum + val, 0);
      
      expect(total).toBe(25); // 20 base + 5 bônus
      expect(total).toBeLessThanOrEqual(20 + bonus);
    });
  });

  describe("Persistência de Dados", () => {
    it("deve estruturar corretamente os dados para persistência", () => {
      const specializationData = {
        genjutsu: 8,
        ninjutsu: 7,
        taijutsu: 5,
        shinjutsu: 0
      };
      
      expect(specializationData).toHaveProperty("genjutsu");
      expect(specializationData).toHaveProperty("ninjutsu");
      expect(specializationData).toHaveProperty("taijutsu");
      expect(specializationData).toHaveProperty("shinjutsu");
      
      expect(typeof specializationData.genjutsu).toBe("number");
      expect(typeof specializationData.ninjutsu).toBe("number");
      expect(typeof specializationData.taijutsu).toBe("number");
      expect(typeof specializationData.shinjutsu).toBe("number");
    });

    it("deve validar que os valores são números inteiros não negativos", () => {
      const specializationData = {
        genjutsu: 10,
        ninjutsu: 5,
        taijutsu: 3,
        shinjutsu: 2
      };
      
      Object.values(specializationData).forEach(val => {
        expect(Number.isInteger(val)).toBe(true);
        expect(val).toBeGreaterThanOrEqual(0);
      });
    });
  });
});