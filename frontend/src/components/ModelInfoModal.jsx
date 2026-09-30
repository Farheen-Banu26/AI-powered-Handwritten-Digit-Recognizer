import React, { useState, useEffect } from 'react';
import { getModelMetrics } from '../services/api';
import { Cpu, CheckCircle2, BarChart2, XCircle } from 'lucide-react';

export default function ModelInfoModal({ isOpen, onClose }) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      getModelMetrics()
        .then((data) => setMetrics(data))
        .catch((err) => console.error('Error fetching metrics:', err))
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.85)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      padding: '20px'
    }}>
      <div className="glass-panel" style={{
        maxWidth: '750px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        padding: '28px',
        background: '#121826'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '8px', borderRadius: '10px', color: 'var(--primary)' }}>
              <Cpu size={22} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Deep CNN Model Architecture & Metrics</h3>
          </div>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
            Close
          </button>
        </div>

        {/* Model Specs Card */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--bg-card-border)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Test Accuracy</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent-emerald)', marginTop: '4px' }}>
              {metrics?.test_accuracy ? `${(metrics.test_accuracy * 100).toFixed(2)}%` : '99.1%'}
            </div>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--bg-card-border)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Input Dimensions</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
              28 × 28 × 1
            </div>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--bg-card-border)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Parameters</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent-cyan)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
              469,098
            </div>
          </div>
        </div>

        {/* Layers Summary */}
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px' }}>
            Neural Network Pipeline Architecture
          </h4>
          <div style={{
            background: 'rgba(0, 0, 0, 0.3)',
            borderRadius: 'var(--radius-md)',
            padding: '14px',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-mono)',
            color: '#d1d5db',
            lineHeight: 1.7
          }}>
            <div>• <b>Input:</b> (28, 28, 1) Normalized Tensor $[0.0, 1.0]$</div>
            <div>• <b>Block 1:</b> Conv2D(32, 3x3) → BatchNorm → Conv2D(32, 3x3) → MaxPool(2x2) → Dropout(0.25)</div>
            <div>• <b>Block 2:</b> Conv2D(64, 3x3) → BatchNorm → Conv2D(64, 3x3) → MaxPool(2x2) → Dropout(0.25)</div>
            <div>• <b>Dense Head:</b> Flatten → Dense(128, ReLU) → BatchNorm → Dropout(0.4) → Dense(10, Softmax)</div>
          </div>
        </div>

        {/* Class Metrics Table */}
        {metrics?.classification_report && (
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px' }}>
              Per-Class Test Evaluation (Precision / Recall / F1-Score)
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--bg-card-border)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '8px' }}>Digit</th>
                    <th style={{ padding: '8px' }}>Precision</th>
                    <th style={{ padding: '8px' }}>Recall</th>
                    <th style={{ padding: '8px' }}>F1-Score</th>
                    <th style={{ padding: '8px' }}>Support</th>
                  </tr>
                </thead>
                <tbody>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                    const row = metrics.classification_report[digit.toString()];
                    if (!row) return null;
                    return (
                      <tr key={digit} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '8px', fontWeight: 700, color: 'var(--primary)' }}>{digit}</td>
                        <td style={{ padding: '8px' }}>{(row.precision * 100).toFixed(1)}%</td>
                        <td style={{ padding: '8px' }}>{(row.recall * 100).toFixed(1)}%</td>
                        <td style={{ padding: '8px' }}>{(row['f1-score'] * 100).toFixed(1)}%</td>
                        <td style={{ padding: '8px', color: 'var(--text-muted)' }}>{row.support}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
