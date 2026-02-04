import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = ['#FF8C69', '#4A5568', '#8B6F47'];

function SaleStatusChart({ artworks }) {
  const counts = {
    'זמין למכירה': 0,
    'נמכר': 0,
    'לא ידוע': 0
  };

  artworks.forEach(art => {
    if (art.saleStatus === 'זמין למכירה') counts['זמין למכירה']++;
    else if (art.saleStatus === 'נמכר') counts['נמכר']++;
    else counts['לא ידוע']++;
  });

  const data = Object.entries(counts).map(([name, value]) => ({ name, value }));

  return (
    <div className="sale-status-chart-inner" style={{ marginBottom: '2rem', padding: '1rem', borderRadius: '8px' }}>
      <h3>🧩 פילוח לפי סטטוס מכירה</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            outerRadius={100}
            fill="#8884d8"
            label
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend verticalAlign="bottom" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default SaleStatusChart;
