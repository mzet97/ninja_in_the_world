import { useEffect, useState } from "react";
import { Plus, Minus } from "lucide-react";

export type SpecializationPoints = {
  genjutsu: number;
  ninjutsu: number;
  taijutsu: number;
  shinjutsu: number;
};

type Props = {
  initialStyle: string;
  onPointsChange: (points: SpecializationPoints) => void;
};

export default function SpecializationPoints({ initialStyle, onPointsChange }: Props) {
  const [points, setPoints] = useState<SpecializationPoints>({ genjutsu: 0, ninjutsu: 0, taijutsu: 0, shinjutsu: 0 });
  const [bonus, setBonus] = useState<SpecializationPoints>({ genjutsu: 0, ninjutsu: 0, taijutsu: 0, shinjutsu: 0 });
  const [maxPoints] = useState(20);

  const totalPoints = Object.values(points).reduce((a, b) => a + b, 0);
  const remainingPoints = maxPoints - totalPoints;

  useEffect(() => {
    const newBonus: SpecializationPoints = { genjutsu: 0, ninjutsu: 0, taijutsu: 0, shinjutsu: 0 };
    if (initialStyle === "ninjutsu") newBonus.ninjutsu = 5;
    if (initialStyle === "taijutsu") newBonus.taijutsu = 5;
    if (initialStyle === "genjutsu") newBonus.genjutsu = 5;
    setBonus(newBonus);
  }, [initialStyle]);

  useEffect(() => {
    onPointsChange(points);
  }, [points, onPointsChange]);

  const handleIncrement = (key: keyof SpecializationPoints) => {
    if (remainingPoints <= 0) return;
    // Limite de pontos base por atributo é 20 (bônus pode levar acima disso)
    if (points[key] >= 20) return;
    setPoints(prev => ({ ...prev, [key]: prev[key] + 1 }));
  };

  const handleDecrement = (key: keyof SpecializationPoints) => {
    if (points[key] <= 0) return;
    setPoints(prev => ({ ...prev, [key]: prev[key] - 1 }));
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-ninja-parchment text-lg font-bold">Atributos</h3>
        <div className="flex items-center gap-2">
          <span className="text-ninja-slate text-sm">Pontos Restantes:</span>
          <span className="text-ninja-parchment font-bold text-lg">{remainingPoints}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(points).map(([key, value]) => {
          const attrKey = key as keyof SpecializationPoints;
          const displayValue = value + bonus[attrKey];
          const isMaxed = value >= 20;
          const canIncrement = remainingPoints > 0 && !isMaxed;
          
          return (
            <div key={key} className="flex flex-col items-center p-4 bg-ninja-charcoal/60 rounded-lg border border-ninja-slate">
              <div className="text-center mb-3">
                <h4 className="text-ninja-parchment font-bold capitalize">{key}</h4>
                {bonus[attrKey] > 0 && (
                  <p className="text-ninja-moonlight text-xs">+{bonus[attrKey]} bônus</p>
                )}
              </div>
              
              <div className="flex items-center gap-5 mb-2">
                <button
                  type="button"
                  onClick={() => handleDecrement(attrKey)}
                  disabled={value <= 0}
                  aria-label={`Remover ponto de ${attrKey}`}
                  title="Remover"
                  className="px-3 py-1 rounded-md border border-ninja-slate text-ninja-parchment bg-ninja-charcoal/70 hover:bg-ninja-slate/60 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Minus className="w-5 h-5" aria-hidden="true" />
                </button>

                <span className="text-ninja-parchment font-bold text-xl min-w-[3rem] text-center">
                  {displayValue}
                </span>

                <button
                  type="button"
                  onClick={() => handleIncrement(attrKey)}
                  disabled={!canIncrement}
                  aria-label={`Adicionar ponto em ${attrKey}`}
                  title="Adicionar"
                  className="px-3 py-1 rounded-md border border-ninja-slate text-ninja-parchment bg-ninja-charcoal/70 hover:bg-ninja-slate/60 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {remainingPoints < 0 && (
        <div className="mt-4 text-ninja-crimson text-sm text-center">
          Você distribuiu mais pontos do que o permitido!
        </div>
      )}
      
      {remainingPoints === 0 && totalPoints > 0 && (
        <div className="mt-4 text-ninja-moonlight text-sm text-center">
          Todos os pontos foram distribuídos!
        </div>
      )}
    </div>
  );
}