import React, { useState } from 'react';
import { Layers, PenTool, UploadCloud, Camera, History, Cpu, Sparkles, Activity } from 'lucide-react';
import DrawingCanvas from './components/DrawingCanvas';
import ImageUploader from './components/ImageUploader';
import WebcamCapture from './components/WebcamCapture';
import ResultCard from './components/ResultCard';
import HistoryDashboard from './components/HistoryDashboard';
import ModelInfoModal from './components/ModelInfoModal';
import HealthStatus from './components/HealthStatus';
import { predictImage, predictUpload, predictWebcam } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('canvas'); // 'canvas' | 'upload' | 'webcam' | 'history' | 'diagnostic'
  const [predictionResult, setPredictionResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showModelModal, setShowModelModal] = useState(false);

  const handlePredict = async (imageData, inputType) => {
    setLoading(true);
    setError(null);
    try {
      let data;
      if (inputType === 'UPLOAD') {
        data = await predictUpload(imageData);
      } else if (inputType === 'WEBCAM') {
        data = await predictWebcam(imageData);
      } else {
        // DRAWING (base64 string)
        data = await predictImage(imageData, inputType);
      }
      setPredictionResult(data);
    } catch (err) {
      console.error('Prediction failed:', err);
      const errMsg = err.response?.data?.detail || err.message || 'Recognition service encountered an error.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const navItems = [
    { id: 'canvas', label: 'Drawing Canvas', icon: PenTool, color: 'var(--primary)' },
    { id: 'upload', label: 'Image Upload', icon: UploadCloud, color: 'var(--accent-cyan)' },
    { id: 'webcam', label: 'Webcam Live', icon: Camera, color: 'var(--accent-emerald)' },
    { id: 'history', label: 'History & Logs', icon: History, color: 'var(--accent-amber)' },
    { id: 'diagnostic', label: 'Health Diagnostic', icon: Activity, color: '#a855f7' }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header Bar */}
      <header style={{
        borderBottom: '1px solid var(--bg-card-border)',
        background: 'rgba(11, 15, 25, 0.85)',
        backdropFilter: 'blur(16px)',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{
          maxWidth: '1240px',
          margin: '0 auto',
          padding: '14px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          {/* Logo & Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 16px rgba(99, 102, 241, 0.35)'
            }}>
              <Layers size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.2rem', fontWeight: 700, letterSpacing: '-0.02em', color: '#fff' }}>
                Handwritten Number Recognition AI
              </h1>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Multi-Digit Segmentation • CNN Confidence Analysis • Voice Output
              </p>
            </div>
          </div>

          {/* Model Metrics Quick Button */}
          <button
            onClick={() => setShowModelModal(true)}
            className="btn btn-secondary"
            style={{ padding: '8px 14px', fontSize: '0.85rem' }}
          >
            <Cpu size={16} color="var(--primary)" />
            <span>CNN Architecture & Accuracy</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <main style={{
        flex: 1,
        maxWidth: '1240px',
        width: '100%',
        margin: '0 auto',
        padding: '32px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}>
        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          gap: '10px',
          overflowX: 'auto',
          paddingBottom: '4px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)'
        }}>
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setError(null);
                }}
                className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                style={{
                  padding: '10px 18px',
                  borderRadius: 'var(--radius-md)',
                  whiteSpace: 'nowrap',
                  fontSize: '0.9rem',
                }}
              >
                <Icon size={18} color={isActive ? '#fff' : tab.color} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Global Error Banner */}
        {error && (
          <div style={{
            background: 'rgba(244, 63, 94, 0.1)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 18px',
            color: 'var(--accent-rose)',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{error}</span>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>✕</button>
          </div>
        )}

        {/* Tab Viewport */}
        <div>
          {activeTab === 'canvas' && (
            <DrawingCanvas onPredict={handlePredict} loading={loading} />
          )}

          {activeTab === 'upload' && (
            <ImageUploader onPredict={handlePredict} loading={loading} />
          )}

          {activeTab === 'webcam' && (
            <WebcamCapture onPredict={handlePredict} loading={loading} />
          )}

          {activeTab === 'history' && (
            <HistoryDashboard />
          )}

          {activeTab === 'diagnostic' && (
            <HealthStatus />
          )}
        </div>

        {/* Prediction Result Display (shown on canvas, upload, webcam tabs) */}
        {activeTab !== 'history' && activeTab !== 'diagnostic' && predictionResult && (
          <ResultCard result={predictionResult} />
        )}
      </main>

      {/* Model Information Modal */}
      <ModelInfoModal
        isOpen={showModelModal}
        onClose={() => setShowModelModal(false)}
      />

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--bg-card-border)',
        padding: '20px 24px',
        textAlign: 'center',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        background: 'rgba(11, 15, 25, 0.5)'
      }}>
        Production Final-Year AI Project • FastAPI • TensorFlow • OpenCV • React • Web Speech API
      </footer>
    </div>
  );
}
