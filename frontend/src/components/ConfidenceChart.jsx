import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export default function ConfidenceChart({ probabilities, selectedDigit }) {
  if (!probabilities || probabilities.length === 0) return null;

  const data = probabilities.map((prob, idx) => ({
    digit: idx.toString(),
    probability: Math.round(prob * 1000) / 10, // e.g. 98.4%
    rawProb: prob,
  }));

  return (
    <div style={{ width: '100%', height: 210 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <XAxis
            dataKey="digit"
            stroke="var(--text-muted)"
            fontSize={12}
            tickLine={false}
          />
          <YAxis
            stroke="var(--text-muted)"
            fontSize={11}
            domain={[0, 100]}
            unit="%"
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload;
                return (
                  <div
                    style={{
                      background: '#182032',
                      border: '1px solid var(--bg-card-border)',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                      fontSize: '0.8rem',
                    }}
                  >
                    <div style={{ color: 'var(--text-muted)' }}>
                      Digit Class: <b style={{ color: '#fff' }}>{item.digit}</b>
                    </div>
                    <div style={{ color: 'var(--primary)', fontWeight: 600, marginTop: '2px' }}>
                      Model Probability: {item.probability}%
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar dataKey="probability" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => {
              const isSelected = parseInt(entry.digit, 10) === selectedDigit;
              return (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    isSelected
                      ? '#6366f1'
                      : entry.probability > 10
                      ? '#38bdf8'
                      : 'rgba(255, 255, 255, 0.12)'
                  }
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
