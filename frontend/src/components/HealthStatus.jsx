import React, { useState, useEffect } from 'react';
import { checkHealth } from '../services/api';
import { Activity, CheckCircle2, XCircle, RefreshCw, Cpu } from 'lucide-react';

export default function HealthStatus() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await checkHealth();
      setHealth(data);
    } catch (err) {
      setError(err.message || 'Unable to connect to backend server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="glass-panel" style={{ padding: '24px', maxWidth: '640px', width: '100%', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'rgba(99, 102, 241, 0.15)',
            padding: '10px',
            borderRadius: '12px',
            color: 'var(--primary)'
          }}>
            <Activity size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>System Health Diagnostic</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              FastAPI Core & AI Inference Subsystem
            </p>
          </div>
        </div>

        <button 
          onClick={fetchHealth} 
          disabled={loading}
          className="btn btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.85rem' }}
          id="btn-refresh-health"
        >
          <RefreshCw size={14} className={loading ? 'spin-animation' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {loading && !health && (
        <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <RefreshCw size={28} className="spin-animation" style={{ margin: '0 auto 12px auto' }} />
          <p>Connecting to backend API...</p>
        </div>
      )}

      {error && (
        <div style={{
          background: 'rgba(244, 63, 94, 0.1)',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          borderRadius: 'var(--radius-md)',
          padding: '16px',
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-start'
        }}>
          <XCircle color="var(--accent-rose)" size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h4 style={{ color: 'var(--accent-rose)', fontWeight: 600, fontSize: '0.95rem' }}>Connection Failed</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>{error}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '8px' }}>
              Ensure FastAPI server is running at <code>http://127.0.0.1:8000</code>
            </p>
          </div>
        </div>
      )}

      {health && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px'
          }}>
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--bg-card-border)'
            }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>API Status</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                <CheckCircle2 size={16} color="var(--accent-emerald)" />
                <span style={{ fontWeight: 600, color: 'var(--accent-emerald)' }}>{health.status}</span>
              </div>
            </div>

            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--bg-card-border)'
            }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Version</span>
              <p style={{ fontWeight: 600, marginTop: '4px', fontFamily: 'var(--font-mono)' }}>v{health.version}</p>
            </div>

            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--bg-card-border)'
            }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>CNN Model</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                <Cpu size={16} color={health.model_loaded ? 'var(--accent-emerald)' : 'var(--accent-amber)'} />
                <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                  {health.model_loaded ? 'Trained Model' : 'Pending Train'}
                </span>
              </div>
            </div>
          </div>

          <div style={{
            background: 'rgba(0, 0, 0, 0.25)',
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-secondary)'
          }}>
            <div>Project: <span style={{ color: '#fff' }}>{health.project}</span></div>
            <div>Upload Directory: <span style={{ color: '#fff' }}>{health.details?.upload_dir ? 'Active' : 'Missing'}</span></div>
            <div>Results Directory: <span style={{ color: '#fff' }}>{health.details?.results_dir ? 'Active' : 'Missing'}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
