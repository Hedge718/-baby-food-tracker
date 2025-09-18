// src/pages/ReportsPage.jsx
import React, { useMemo } from 'react';
import { useData } from '../context/DataContext';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, Legend } from 'recharts';
import PageHeader from '../components/PageHeader';

const COLORS = ['#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

export default function ReportsPage() {
  const { history } = useData();

  // Memoized data processing
  const processedData = useMemo(() => {
    const eatenTotal = history
      .filter(h => h.type === 'eaten' || h.type === 'cooked')
      .reduce((sum, h) => sum + (h.amount || 0), 0);

    const wastedTotal = history
      .filter(h => h.type === 'wasted')
      .reduce((sum, h) => sum + (h.amount || 0), 0);

    const dailyConsumption = history
      .filter(h => h.type === 'eaten' || h.type === 'cooked')
      .reduce((acc, h) => {
        const day = new Date(h.timestamp).toISOString().slice(0, 10);
        acc[day] = (acc[day] || 0) + (h.amount || 0);
        return acc;
      }, {});

    const last7Days = Object.entries(dailyConsumption).sort(([a], [b]) => a.localeCompare(b)).slice(-7);

    const mostFrequentFoods = history
      .filter(h => h.type === 'eaten')
      .reduce((acc, h) => {
        acc[h.name] = (acc[h.name] || 0) + (h.amount || 0);
        return acc;
      }, {});

    const top5Foods = Object.entries(mostFrequentFoods)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    return {
      eatenTotal,
      wastedTotal,
      pieData: [{ name: 'Eaten', value: eatenTotal }, { name: 'Wasted', value: wastedTotal }],
      dailyLineData: last7Days.map(([date, count]) => ({ date, count })),
      topFoodsData: top5Foods.map(([name, count]) => ({ name, count })),
    };
  }, [history]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Reports"
        subtitle="Analyze feeding habits, waste, and popular foods."
      />

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card text-center">
          <h4 className="text-muted">Total Eaten</h4>
          <p className="text-3xl font-bold">{processedData.eatenTotal} <span className="text-lg font-normal">cubes</span></p>
        </div>
        <div className="card text-center">
          <h4 className="text-muted">Total Wasted</h4>
          <p className="text-3xl font-bold">{processedData.wastedTotal} <span className="text-lg font-normal">cubes</span></p>
        </div>
        <div className="card text-center">
          <h4 className="text-muted">Waste Rate</h4>
          <p className="text-3xl font-bold">
            {processedData.eatenTotal > 0 ? ((processedData.wastedTotal / (processedData.eatenTotal + processedData.wastedTotal)) * 100).toFixed(1) : 0}%
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card h-80">
          <h4 className="font-semibold mb-4">Consumption (Last 7 Days)</h4>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={processedData.dailyLineData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.35)" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2} name="Cubes Eaten" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card h-80">
          <h4 className="font-semibold mb-4">Top 5 Most Eaten Foods</h4>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={processedData.topFoodsData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.35)" />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={80} />
              <Tooltip />
              <Bar dataKey="count" name="Cubes Eaten" radius={[0, 4, 4, 0]}>
                {processedData.topFoodsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
