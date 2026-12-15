import React, { useState, useEffect } from 'react';
import { getHistory, deleteHistoryRecord, clearAllHistory } from '../services/api';
import { History, Trash2, Volume2, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import { useSpeech } from '../hooks/useSpeech';

export default function HistoryDashboard() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { speak } = useSpeech();

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHistory(50, 0);
      setHistory(data.items || []);
    } catch (err) {
      setError('Failed to load recognition history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteHistoryRecord(id);
      setHistory(history.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all history records?')) return;
    try {
      await clearAllHistory();
      setHistory([]);
    } catch (err) {
      console.error('Clear history error:', err);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '24px', width: '100%', marginTop: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={20} color="var(--primary)" />
            Prediction History & Logs
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Persisted in SQLite database with latency and confidence telemetry
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={fetchHistory}
            disabled={loading}
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            <RefreshCw size={14} className={loading ? 'spin-animation' : ''} />
            <span>Refresh</span>
          </button>

          {history.length > 0 && (
            <button
              onClick={handleClearAll}
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.8rem', color: 'var(--accent-rose)' }}
            >
              <Trash2 size={14} />
              <span>Clear History</span>
            </button>
          )}
        </div>
      </div>

      {loading && history.length === 0 && (
        <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <RefreshCw size={24} className="spin-animation" style={{ margin: '0 auto 8px auto' }} />
          <p>Loading history records...</p>
        </div>
      )}

      {error && (
        <div style={{
          background: 'rgba(244, 63, 94, 0.1)',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          borderRadius: 'var(--radius-md)',
          padding: '12px',
          color: 'var(--accent-rose)',
          fontSize: '0.85rem',
          display: 'flex',
          gap: '8px'
        }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {!loading && history.length === 0 && !error && (
        <div style={{
          padding: '40px 20px',
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.9rem'
        }}>
          No recognition records yet. Draw, upload, or capture a number to populate the database!
        </div>
      )}

      {history.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--bg-card-border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '10px 12px' }}>Timestamp</th>
                <th style={{ padding: '10px 12px' }}>Input</th>
                <th style={{ padding: '10px 12px' }}>Recognized</th>
                <th style={{ padding: '10px 12px' }}>Confidence</th>
                <th style={{ padding: '10px 12px' }}>Latency</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr
                  key={item.id}
                  style={{
                    borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                    transition: 'background 0.15s ease'
                  }}
                >
                  <td style={{ padding: '12px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                      {item.input_type}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      color: item.has_low_confidence ? 'var(--accent-amber)' : '#fff'
                    }}>
                      {item.recognized_number}
                    </span>
                  </td>
                  <td style={{ padding: '12px', fontWeight: 600, color: item.has_low_confidence ? 'var(--accent-amber)' : 'var(--accent-emerald)' }}>
                    {Math.round(item.average_confidence * 1000) / 10}%
                  </td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)' }}>
                    {item.processing_time_ms} ms
                  </td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => {
                          const spokenNumber = item.recognized_number ? (item.recognized_number.replace(/^0+/, '') || '0') : item.recognized_number;
                          speak(item.digit_count === 1 ? `The recognized digit is ${spokenNumber}` : `The recognized number is ${spokenNumber}`);
                        }}
                        className="btn btn-secondary"
                        style={{ padding: '6px', borderRadius: '6px' }}
                        title="Speak"
                      >
                        <Volume2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="btn btn-secondary"
                        style={{ padding: '6px', borderRadius: '6px', color: 'var(--accent-rose)' }}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
