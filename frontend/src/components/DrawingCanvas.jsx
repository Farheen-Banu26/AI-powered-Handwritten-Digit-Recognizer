import React, { useRef, useState, useEffect } from 'react';
import { Eraser, Trash2, Send, PenTool, Sparkles, Sliders } from 'lucide-react';

export default function DrawingCanvas({ onPredict, loading }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEraser, setIsEraser] = useState(false);
  const [lineWidth, setLineWidth] = useState(16);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Initialize canvas with pure white background
  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setHasDrawn(false);
  };

  useEffect(() => {
    initCanvas();
  }, []);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if (e.touches && e.touches[0]) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);

    setIsDrawing(true);
    setHasDrawn(true);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = isEraser ? '#ffffff' : '#000000';
    ctx.lineWidth = isEraser ? lineWidth * 2.5 : lineWidth;
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const handleClear = () => {
    initCanvas();
  };

  const handleSubmit = () => {
    if (!hasDrawn || !canvasRef.current) return;
    const base64Image = canvasRef.current.toDataURL('image/png');
    onPredict(base64Image, 'DRAWING');
  };

  return (
    <div className="glass-panel" style={{ padding: '24px', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PenTool size={20} color="var(--primary)" />
            Digital Drawing Canvas
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Draw single or multi-digit numbers (e.g. <code>8</code>, <code>23679</code>) with natural spacing
          </p>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={() => setIsEraser(!isEraser)}
            className={`btn ${isEraser ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '8px 12px', fontSize: '0.85rem' }}
            title="Toggle Eraser"
          >
            <Eraser size={16} />
            <span>Eraser</span>
          </button>

          <button
            onClick={handleClear}
            className="btn btn-secondary"
            style={{ padding: '8px 12px', fontSize: '0.85rem' }}
            title="Clear Canvas"
          >
            <Trash2 size={16} color="var(--accent-rose)" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Canvas Drawing Area */}
      <div style={{
        position: 'relative',
        background: '#ffffff',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.15)',
        border: '2px solid rgba(255, 255, 255, 0.15)',
        display: 'flex',
        justifyContent: 'center'
      }}>
        <canvas
          ref={canvasRef}
          width={600}
          height={240}
          style={{
            touchAction: 'none',
            cursor: isEraser ? 'cell' : 'crosshair',
            width: '100%',
            maxWidth: '600px',
            height: '240px',
            display: 'block'
          }}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>

      {/* Canvas Toolset & Submit */}
      <div style={{
        marginTop: '18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        {/* Stroke Width Slider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sliders size={16} color="var(--text-muted)" />
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Stroke Width:</span>
          <input
            type="range"
            min="6"
            max="32"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            style={{ width: '100px', accentColor: 'var(--primary)', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)', color: '#fff' }}>{lineWidth}px</span>
        </div>

        {/* Predict Action Button */}
        <button
          onClick={handleSubmit}
          disabled={!hasDrawn || loading}
          className="btn btn-primary"
          style={{ padding: '10px 24px' }}
          id="btn-predict-canvas"
        >
          {loading ? (
            <>
              <div className="spin-animation" style={{ width: '16px', height: '16px', border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%' }} />
              <span>Analyzing Digits...</span>
            </>
          ) : (
            <>
              <Sparkles size={18} />
              <span>Recognize Drawing</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
