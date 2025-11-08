'use client';

import { useEffect, useState } from 'react';

export default function DashboardCharts() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Dados mockados para os gráficos
  const chartData = {
    playerGrowth: {
      labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
      data: [1200, 1900, 3000, 5000, 6200, 7800]
    },
    activityDistribution: {
      labels: ['Missões', 'PVP', 'Treinamento', 'Social', 'Exploração'],
      data: [35, 25, 20, 12, 8]
    },
    revenue: {
      labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
      data: [15000, 22000, 35000, 48000, 52000, 65000]
    }
  };

  if (!isClient) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Carregando gráficos...</h3>
        <div className="animate-pulse">
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Gráfico de Crescimento de Jogadores */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Crescimento de Jogadores</h3>
        <div className="h-64 flex items-end justify-between space-x-2">
          {chartData.playerGrowth.data.map((value, index) => (
            <div key={index} className="flex flex-col items-center flex-1">
              <div 
                className="bg-blue-500 rounded-t w-full transition-all duration-500 hover:bg-blue-600"
                style={{ height: `${(value / Math.max(...chartData.playerGrowth.data)) * 100}%` }}
              >
                <div className="text-xs text-white text-center pt-1 font-medium">
                  {value}
                </div>
              </div>
              <div className="text-xs text-gray-600 mt-2">
                {chartData.playerGrowth.labels[index]}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gráfico de Distribuição de Atividades */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Distribuição de Atividades</h3>
        <div className="grid grid-cols-2 gap-4">
          {chartData.activityDistribution.labels.map((label, index) => {
            const percentage = chartData.activityDistribution.data[index];
            const colors = ['bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500', 'bg-red-500'];
            return (
              <div key={index} className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded ${colors[index]}`}></div>
                <div className="flex-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">{label}</span>
                    <span className="text-gray-900 font-medium">{percentage}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                    <div 
                      className={`${colors[index]} h-2 rounded-full transition-all duration-500`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gráfico de Receita */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Receita Mensal</h3>
        <div className="h-64 flex items-end justify-between space-x-2">
          {chartData.revenue.data.map((value, index) => (
            <div key={index} className="flex flex-col items-center flex-1">
              <div 
                className="bg-green-500 rounded-t w-full transition-all duration-500 hover:bg-green-600"
                style={{ height: `${(value / Math.max(...chartData.revenue.data)) * 100}%` }}
              >
                <div className="text-xs text-white text-center pt-1 font-medium">
                  R${(value / 1000).toFixed(0)}k
                </div>
              </div>
              <div className="text-xs text-gray-600 mt-2">
                {chartData.revenue.labels[index]}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}