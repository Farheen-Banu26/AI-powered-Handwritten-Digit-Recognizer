import React, { useState } from 'react';
import { Volume2, AlertTriangle, Eye, Layers, Clock, Sparkles, HelpCircle, Activity } from 'lucide-react';
import ConfidenceChart from './ConfidenceChart';
import { useSpeech } from '../hooks/useSpeech';

export default function ResultCard({ result }) {
  const { speak, speaking, supported } = useSpeech();
  const [selectedDigitIndex, setSelectedDigitIndex] = useState(0);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const [activeDebugTab, setActiveDebugTab] = useState('annotated');

  if (!result) return null;

  const {
    recognized_number,
    digit_count,
    digits,
    average_confidence,
    has_low_confidence,
    processing_time_ms,
    input_type,
    debug_visuals,
    voice_text,
  } = result;

  const currentDigitData = digits && digits[selectedDigitIndex] ? digits[selectedDigitIndex] : null;

  return (
    <div className="glass-panel" style={{ padding: '28px', width: '100%', marginTop: '24px' }}>
      {/* Header Info */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="badge badge-primary">{input_type} INPUT</span>
          <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} />
            {processing_time_ms} ms
          </span>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: '#d1d5db' }}>
            {digit_count} {digit_count === 1 ? 'Digit' : 'Digits'} Detected
          </span>
        </div>

        {debug_visuals && (
          <button
            onClick={() => setShowDebugModal(true)}
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            <Eye size={14} />
            <span>View CV Debug Pipeline</span>
          </button>
        )}
      </div>

      {/* Main Recognized Number Display */}
      <div style={{
        margin: '24px 0',
        padding: '24px',
        background: 'linear-gradient(180deg, rgba(99, 102, 241, 0.08) 0%, rgba(18, 24, 38, 0.4) 100%)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--bg-card-border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center'
      }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Recognized Number
        </span>

        {recognized_number ? (
          <div style={{
            fontSize: '3.75rem',
            fontWeight: 800,
            fontFamily: 'var(--font-mono)',
            letterSpacing: '0.15em',
            margin: '8px 0',
            background: 'linear-gradient(135deg, #ffffff 30%, #818cf8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: '0 0 30px rgba(99, 102, 241, 0.3)'
          }}>
            {recognized_number}
          </div>
        ) : (
          <div style={{ fontSize: '1.25rem', color: 'var(--text-muted)', margin: '16px 0' }}>
            No digits detected
          </div>
        )}

        {/* Overall Confidence & Voice Synthesis Action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Average Model Confidence:{' '}
            <b style={{ color: has_low_confidence ? 'var(--accent-amber)' : 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>
              {Math.round(average_confidence * 1000) / 10}%
            </b>
          </div>

          {recognized_number && supported && (
            <button
              onClick={() => speak(voice_text)}
              className="btn btn-primary"
              style={{ padding: '6px 14px', fontSize: '0.85rem' }}
              title="Speak Recognized Result"
            >
              <Volume2 size={16} className={speaking ? 'pulse-animation' : ''} />
              <span>{speaking ? 'Speaking...' : 'Speak Result'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Low Confidence Warning Alert */}
      {has_low_confidence && (
        <div style={{
          marginBottom: '20px',
          background: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: 'var(--accent-amber)',
          fontSize: '0.875rem'
        }}>
          <AlertTriangle size={20} style={{ flexShrink: 0 }} />
          <div>
            <b>Uncertain Prediction Warning:</b> One or more digits have model confidence below 70%.
            Please inspect the XAI feature attribution below or write with clearer stroke spacing.
          </div>
        </div>
      )}

      {/* Per-Digit Breakdown Cards & XAI Selector */}
      {digits && digits.length > 0 && (
        <div>
          <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="var(--primary)" />
            Per-Digit Explainability & XAI Inspection:
          </h4>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: '12px',
            marginBottom: '20px'
          }}>
            {digits.map((digitItem, idx) => {
              const isSelected = idx === selectedDigitIndex;
              const confPct = Math.round(digitItem.confidence * 1000) / 10;
              return (
                <div
                  key={idx}
                  onClick={() => setSelectedDigitIndex(idx)}
                  style={{
                    background: isSelected ? 'rgba(99, 102, 241, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                    border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--bg-card-border)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: '12px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.2s ease',
                    boxShadow: isSelected ? '0 0 16px rgba(99, 102, 241, 0.25)' : 'none'
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Digit #{idx + 1}
                  </div>

                  {digitItem.preview && (
                    <img
                      src={digitItem.preview}
                      alt={`Digit ${idx + 1}`}
                      style={{
                        width: '40px',
                        height: '40px',
                        margin: '6px auto',
                        borderRadius: '4px',
                        background: '#000',
                        border: '1px solid rgba(255,255,255,0.1)',
                        imageRendering: 'pixelated'
                      }}
                    />
                  )}

                  <div style={{
                    fontSize: '1.75rem',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    color: digitItem.is_uncertain ? 'var(--accent-amber)' : '#fff'
                  }}>
                    {digitItem.digit}
                  </div>

                  <div style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: digitItem.is_uncertain ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                    marginTop: '2px'
                  }}>
                    {confPct}%
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dedicated "Why did the CNN predict this?" Explainability Section */}
          {currentDigitData && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.35)',
              border: '1px solid var(--bg-card-border)',
              borderRadius: 'var(--radius-md)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px'
            }}>
              {/* Header Title */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={18} color="var(--primary)" />
                  <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#fff' }}>
                    Why did the CNN predict Digit #{selectedDigitIndex + 1} as "{currentDigitData.digit}"?
                  </span>
                </div>
                <span className="badge badge-info" style={{ fontSize: '0.75rem' }}>
                  Confidence: {Math.round(currentDigitData.confidence * 1000) / 10}%
                </span>
              </div>

              {/* Attribution Visual Gallery (Original Crop, 28x28 Model Input, Grad-CAM Heatmap, Superimposed Overlay) */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '14px',
                padding: '16px',
                background: 'rgba(11, 15, 25, 0.6)',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.06)'
              }}>
                {/* 1. Original High-Res Crop */}
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                    1. Original Crop
                  </span>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    margin: '0 auto',
                    background: '#000',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden'
                  }}>
                    <img
                      src={currentDigitData.original_crop || currentDigitData.preview}
                      alt="Original Crop"
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                  </div>
                </div>

                {/* 2. 28x28 Normalized Model Input */}
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                    2. 28×28 Model Input
                  </span>
                  <div style={{
                    width: '80px',
                    height: '80px',
                    margin: '0 auto',
                    background: '#000',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden'
                  }}>
                    <img
                      src={currentDigitData.preview}
                      alt="28x28 Input"
                      style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
                    />
                  </div>
                </div>

                {/* 3. Grad-CAM Activation Heatmap */}
                {currentDigitData.gradcam_heatmap && (
                  <div style={{ textAlign: 'center' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--accent-cyan)', display: 'block', marginBottom: '6px' }}>
                      3. Grad-CAM Heatmap
                    </span>
                    <div style={{
                      width: '80px',
                      height: '80px',
                      margin: '0 auto',
                      background: '#000',
                      border: '1px solid rgba(6, 182, 212, 0.3)',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden'
                    }}>
                      <img
                        src={currentDigitData.gradcam_heatmap}
                        alt="Grad-CAM Heatmap"
                        style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
                      />
                    </div>
                  </div>
                )}

                {/* 4. Superimposed Feature Attribution */}
                {currentDigitData.gradcam_overlay && (
                  <div style={{ textAlign: 'center' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', display: 'block', marginBottom: '6px' }}>
                      4. Salient Overlay
                    </span>
                    <div style={{
                      width: '80px',
                      height: '80px',
                      margin: '0 auto',
                      background: '#000',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden'
                    }}>
                      <img
                        src={currentDigitData.gradcam_overlay}
                        alt="Grad-CAM Overlay"
                        style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Salient Morphological Attribution Note */}
              {currentDigitData.explanation && (
                <div style={{
                  padding: '10px 14px',
                  background: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                  borderRadius: '6px',
                  fontSize: '0.82rem',
                  color: '#c7d2fe',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <HelpCircle size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <span>
                    <strong>Feature Attribution: </strong>{currentDigitData.explanation}
                  </span>
                </div>
              )}

              {/* 10-Class Softmax Probability Distribution Chart */}
              <div>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                  Softmax Probability Distribution (Classes 0–9):
                </span>
                <ConfidenceChart
                  probabilities={currentDigitData.probabilities}
                  selectedDigit={currentDigitData.digit}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* CV Debug Pipeline Modal */}
      {showDebugModal && debug_visuals && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '700px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '24px',
            background: '#121826'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={20} color="var(--primary)" />
                Computer Vision Preprocessing Pipeline Inspection
              </h3>
              <button
                onClick={() => setShowDebugModal(false)}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Close
              </button>
            </div>

            {/* Debug Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
              {[
                { id: 'annotated', label: '1. Detected Bounding Boxes' },
                { id: 'binary', label: '2. Ink Binarized' },
                { id: 'illumination', label: '3. Illumination Corrected' },
                { id: 'grayscale', label: '4. Grayscale' },
                { id: 'original', label: '5. Raw Input Image' }
              ].map((tab) => {
                if (!debug_visuals[tab.id]) return null;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveDebugTab(tab.id)}
                    className={`btn ${activeDebugTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Active Image Visual */}
            <div style={{
              background: '#000',
              borderRadius: 'var(--radius-md)',
              padding: '12px',
              textAlign: 'center',
              border: '1px solid var(--bg-card-border)'
            }}>
              <img
                src={debug_visuals[activeDebugTab]}
                alt={activeDebugTab}
                style={{ maxWidth: '100%', maxHeight: '380px', objectFit: 'contain' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
