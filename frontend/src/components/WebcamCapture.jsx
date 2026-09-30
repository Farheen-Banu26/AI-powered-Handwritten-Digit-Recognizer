import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactCrop from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  Camera,
  CameraOff,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Play,
  Crop,
  RotateCcw,
  Check,
  Eye,
  Maximize2,
  Layers,
  Info
} from 'lucide-react';

/**
 * Webcam Capture & Precision Crop Module
 * State Machine:
 * IDLE -> CAMERA_ACTIVE -> CROPPING -> CROPPED_PREVIEW -> RECOGNIZING -> RESULT
 */

export default function WebcamCapture({ onPredict, loading }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const imgRef = useRef(null);

  // Machine state
  const [uiState, setUiState] = useState('IDLE'); // 'IDLE' | 'CAMERA_ACTIVE' | 'CROPPING' | 'CROPPED_PREVIEW' | 'RECOGNIZING' | 'RESULT'
  const [errorMessage, setErrorMessage] = useState(null);
  const [videoReady, setVideoReady] = useState(false);
  const [resolution, setResolution] = useState({ width: 0, height: 0 });

  // Image storage
  const [capturedImage, setCapturedImage] = useState(null); // Full-res raw captured base64
  const [croppedImage, setCroppedImage] = useState(null);   // Extracted high-res cropped base64

  // Dimensions & Coordinate Tracking for pixel-perfect mapping & live debugging
  const [imgDimensions, setImgDimensions] = useState({
    naturalWidth: 0,
    naturalHeight: 0,
    displayedWidth: 0,
    displayedHeight: 0,
  });

  // react-image-crop state (in percent to start nicely centered)
  const [crop, setCrop] = useState({
    unit: '%',
    x: 10,
    y: 15,
    width: 80,
    height: 70,
  });
  const [completedCrop, setCompletedCrop] = useState(null);

  // Stop camera helper
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.error('Error stopping track:', e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setVideoReady(false);
    setUiState('IDLE');
  }, []);

  // Start camera stream
  const startCamera = async () => {
    if (streamRef.current) {
      stopCamera();
    }

    setErrorMessage(null);
    setVideoReady(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage('Camera API is not supported in this browser context (requires HTTPS or localhost).');
      setUiState('CAMERA_ERROR');
      return;
    }

    try {
      let mediaStream = null;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1920, min: 1280 },
            height: { ideal: 1080, min: 720 },
          },
          audio: false,
        });
      } catch (err1) {
        console.warn('High-res camera request fallback:', err1);
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: 'user',
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch (err2) {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
      }

      streamRef.current = mediaStream;

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          console.warn('video.play() warning:', playErr);
        }
      }
      setUiState('CAMERA_ACTIVE');
    } catch (err) {
      console.error('Camera start error:', err);
      let message = 'Unable to access camera.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        message = 'Camera permission was denied. Please allow camera permissions in your browser.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        message = 'No camera device found.';
      } else if (err.name === 'NotReadableError') {
        message = 'Camera is currently locked by another application.';
      } else if (err.message) {
        message = `Camera error: ${err.message}`;
      }
      setErrorMessage(message);
      setUiState('CAMERA_ERROR');
    }
  };

  // Keep video source active
  useEffect(() => {
    if (uiState === 'CAMERA_ACTIVE' && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch((e) => console.warn('Play attempt on mount:', e));
      }
    }
  }, [uiState]);

  // Video metadata
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const w = videoRef.current.videoWidth;
      const h = videoRef.current.videoHeight;
      setResolution({ width: w, height: h });
      if (videoRef.current.readyState >= 2) {
        setVideoReady(true);
      }
    }
  };

  const handleCanPlay = () => {
    if (videoRef.current) {
      const w = videoRef.current.videoWidth;
      const h = videoRef.current.videoHeight;
      if (w > 0 && h > 0) {
        setResolution({ width: w, height: h });
      }
      setVideoReady(true);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch (e) {
            console.error('Error stopping track on unmount:', e);
          }
        });
        streamRef.current = null;
      }
    };
  }, []);

  // Sync state when prediction completes
  useEffect(() => {
    if (uiState === 'RECOGNIZING' && !loading) {
      setUiState('RESULT');
    }
  }, [loading, uiState]);

  // STEP 2: CAPTURE FULL-RES RAW VIDEO FRAME
  const captureFrame = () => {
    if (!videoRef.current || !videoReady) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const fullResBase64 = canvas.toDataURL('image/png');
    setCapturedImage(fullResBase64);
    // Reset crop to centered box
    setCrop({
      unit: '%',
      x: 10,
      y: 15,
      width: 80,
      height: 70,
    });
    setCompletedCrop(null);
    setUiState('CROPPING');
  };

  // Handle captured image loaded in DOM
  const onImageLoad = (e) => {
    const { width, height, naturalWidth, naturalHeight } = e.currentTarget;
    setImgDimensions({
      naturalWidth,
      naturalHeight,
      displayedWidth: width,
      displayedHeight: height,
    });
  };

  // STEP 4 & 5: GENERATE CROPPED IMAGE USING EXACT SOURCE PIXEL COORDINATES
  const executeCrop = () => {
    if (!imgRef.current) return;
    const image = imgRef.current;

    // Determine crop in rendered pixels
    const cropToUse = completedCrop || crop;
    if (!cropToUse || cropToUse.width === 0 || cropToUse.height === 0) {
      setErrorMessage('Please select a valid area containing handwritten digits.');
      return;
    }

    let displayedCropX, displayedCropY, displayedCropW, displayedCropH;

    if (cropToUse.unit === '%') {
      displayedCropX = (cropToUse.x / 100) * image.width;
      displayedCropY = (cropToUse.y / 100) * image.height;
      displayedCropW = (cropToUse.width / 100) * image.width;
      displayedCropH = (cropToUse.height / 100) * image.height;
    } else {
      displayedCropX = cropToUse.x;
      displayedCropY = cropToUse.y;
      displayedCropW = cropToUse.width;
      displayedCropH = cropToUse.height;
    }

    // Scale from displayed <img> dimensions to native pixel dimensions
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    const sourceX = Math.max(0, Math.round(displayedCropX * scaleX));
    const sourceY = Math.max(0, Math.round(displayedCropY * scaleY));
    const sourceW = Math.min(image.naturalWidth - sourceX, Math.round(displayedCropW * scaleX));
    const sourceH = Math.min(image.naturalHeight - sourceY, Math.round(displayedCropH * scaleY));

    if (sourceW < 10 || sourceH < 10) {
      setErrorMessage('Crop area is too small. Please select a larger region around the handwriting.');
      return;
    }

    // Render precise crop on native canvas
    const canvas = document.createElement('canvas');
    canvas.width = sourceW;
    canvas.height = sourceH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
      image,
      sourceX,
      sourceY,
      sourceW,
      sourceH,
      0,
      0,
      sourceW,
      sourceH
    );

    const croppedDataUrl = canvas.toDataURL('image/png');
    setCroppedImage(croppedDataUrl);
    setUiState('CROPPED_PREVIEW');
  };

  // STEP 6: SEND EXACT CROPPED IMAGE FOR RECOGNITION
  const recognizeCroppedImage = () => {
    if (!croppedImage) return;
    setUiState('RECOGNIZING');
    onPredict(croppedImage, 'WEBCAM');
  };

  // Retake photo action
  const retakePhoto = () => {
    setCapturedImage(null);
    setCroppedImage(null);
    setErrorMessage(null);
    setUiState('CAMERA_ACTIVE');
  };

  // Crop again on the same photo
  const cropAgain = () => {
    setCroppedImage(null);
    setUiState('CROPPING');
  };

  // Reset crop box
  const resetCropBox = () => {
    setCrop({
      unit: '%',
      x: 10,
      y: 15,
      width: 80,
      height: 70,
    });
    setCompletedCrop(null);
  };

  // Computed source coordinates for live debug section
  const scaleX = imgDimensions.displayedWidth > 0 ? (imgDimensions.naturalWidth / imgDimensions.displayedWidth) : 1;
  const scaleY = imgDimensions.displayedHeight > 0 ? (imgDimensions.naturalHeight / imgDimensions.displayedHeight) : 1;
  const currentCrop = completedCrop || crop;
  const debugSourceX = Math.round((currentCrop.unit === '%' ? (currentCrop.x / 100) * imgDimensions.displayedWidth : currentCrop.x) * scaleX);
  const debugSourceY = Math.round((currentCrop.unit === '%' ? (currentCrop.y / 100) * imgDimensions.displayedHeight : currentCrop.y) * scaleY);
  const debugSourceW = Math.round((currentCrop.unit === '%' ? (currentCrop.width / 100) * imgDimensions.displayedWidth : currentCrop.width) * scaleX);
  const debugSourceH = Math.round((currentCrop.unit === '%' ? (currentCrop.height / 100) * imgDimensions.displayedHeight : currentCrop.height) * scaleY);

  return (
    <div className="glass-panel" style={{ padding: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Camera size={20} color="var(--accent-emerald)" />
            Webcam Capture & Precision Crop
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Capture a frame and drag the crop box to isolate the exact handwritten number
          </p>
        </div>

        {/* State Badges & Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {uiState === 'CAMERA_ACTIVE' && (
            <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
              Live {resolution.width > 0 ? `(${resolution.width}×${resolution.height})` : 'Active'}
            </span>
          )}

          {uiState === 'CROPPING' && (
            <span className="badge badge-warning" style={{ fontSize: '0.75rem', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
              Step 2: Select Crop Area
            </span>
          )}

          {uiState === 'CROPPED_PREVIEW' && (
            <span className="badge badge-info" style={{ fontSize: '0.75rem', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4', border: '1px solid rgba(6, 182, 212, 0.3)' }}>
              Step 3: Confirm Cropped Image
            </span>
          )}

          {uiState === 'CAMERA_ACTIVE' && (
            <button
              onClick={stopCamera}
              className="btn btn-secondary"
              style={{ padding: '8px 14px', fontSize: '0.85rem' }}
              id="btn-turn-off-camera"
            >
              <CameraOff size={16} color="var(--accent-rose)" />
              <span>Turn Off Camera</span>
            </button>
          )}
        </div>
      </div>

      {/* VIEWPORT STEP 1: IDLE / START WEBCAM */}
      {uiState === 'IDLE' && (
        <div
          style={{
            border: '1px solid var(--bg-card-border)',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(0, 0, 0, 0.35)',
            padding: '48px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(16, 185, 129, 0.12)',
              color: 'var(--accent-emerald)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Camera size={30} />
          </div>

          <div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Webcam Is Inactive</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Click below to grant camera access and start the live capture feed
            </p>
          </div>

          <button
            onClick={startCamera}
            className="btn btn-primary"
            style={{ background: 'linear-gradient(135deg, #10b981, #059669)', padding: '10px 24px' }}
            id="btn-start-webcam"
          >
            <Play size={18} />
            <span>Start Webcam</span>
          </button>
        </div>
      )}

      {/* VIEWPORT STEP 1 (ACTIVE): LIVE CAMERA FEED */}
      {uiState === 'CAMERA_ACTIVE' && (
        <div>
          <div
            style={{
              position: 'relative',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              background: '#000000',
              border: '2px solid rgba(16, 185, 129, 0.3)',
              minHeight: '280px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={handleLoadedMetadata}
              onCanPlay={handleCanPlay}
              style={{
                width: '100%',
                maxHeight: '400px',
                objectFit: 'contain',
                display: 'block',
                background: '#000000',
              }}
            />

            {/* Viewfinder Target Guide */}
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '70%',
                height: '60%',
                border: '2px dashed rgba(16, 185, 129, 0.85)',
                borderRadius: '12px',
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                paddingBottom: '10px',
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.3)',
              }}
            >
              <span
                style={{
                  background: 'rgba(0, 0, 0, 0.8)',
                  padding: '4px 12px',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  color: '#34d399',
                  fontWeight: 500,
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                }}
              >
                Position Handwritten Number Here
              </span>
            </div>
          </div>

          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Step 1: Position your paper and click <strong>Capture Photo</strong>
            </span>
            <button
              onClick={captureFrame}
              disabled={!videoReady}
              className="btn btn-primary"
              style={{
                padding: '11px 24px',
                background: videoReady ? 'linear-gradient(135deg, #10b981, #059669)' : 'rgba(255, 255, 255, 0.1)',
              }}
              id="btn-capture-webcam"
            >
              <Camera size={18} />
              <span>Capture Photo</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEWPORT STEP 2 & 3: REACT-IMAGE-CROP WITH PIXEL-PERFECT COORDINATES */}
      {uiState === 'CROPPING' && capturedImage && (
        <div>
          <div
            style={{
              background: '#000000',
              borderRadius: 'var(--radius-md)',
              border: '2px solid rgba(99, 102, 241, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '12px',
              overflow: 'auto',
            }}
          >
            <ReactCrop
              crop={crop}
              onChange={(pixelCrop, percentCrop) => setCrop(percentCrop)}
              onComplete={(pixelCrop, percentCrop) => setCompletedCrop(pixelCrop)}
              style={{ maxHeight: '460px' }}
            >
              <img
                ref={imgRef}
                src={capturedImage}
                alt="Captured Frame"
                onLoad={onImageLoad}
                style={{
                  maxWidth: '100%',
                  maxHeight: '440px',
                  display: 'block',
                  borderRadius: '4px',
                }}
              />
            </ReactCrop>
          </div>

          {/* Precision Coordinate Live Debug Panel */}
          <div
            style={{
              marginTop: '12px',
              background: 'rgba(0, 0, 0, 0.4)',
              border: '1px solid var(--bg-card-border)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 14px',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '8px',
            }}
          >
            <div>
              <b style={{ color: 'var(--text-secondary)' }}>Source Native: </b>
              {imgDimensions.naturalWidth} × {imgDimensions.naturalHeight} px
            </div>
            <div>
              <b style={{ color: 'var(--text-secondary)' }}>Rendered Size: </b>
              {imgDimensions.displayedWidth} × {imgDimensions.displayedHeight} px
            </div>
            <div>
              <b style={{ color: 'var(--accent-cyan)' }}>Source Crop Origin: </b>
              X={debugSourceX}, Y={debugSourceY}
            </div>
            <div>
              <b style={{ color: 'var(--accent-emerald)' }}>Source Crop Extents: </b>
              {debugSourceW} × {debugSourceH} px
            </div>
          </div>

          {/* Crop Control Bar */}
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={resetCropBox}
                className="btn btn-secondary"
                style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                id="btn-reset-crop"
              >
                <Maximize2 size={15} />
                <span>Reset Selection</span>
              </button>
              <button
                onClick={retakePhoto}
                className="btn btn-secondary"
                style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                id="btn-retake-crop"
              >
                <RotateCcw size={15} />
                <span>Retake Photo</span>
              </button>
            </div>

            <button
              onClick={executeCrop}
              className="btn btn-primary"
              style={{ padding: '10px 22px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
              id="btn-confirm-crop"
            >
              <Check size={18} />
              <span>Crop & Continue</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEWPORT STEP 4 & 5: THREE PREVIEWS INSPECTION (ORIGINAL, SELECTED, FINAL CROP) */}
      {(uiState === 'CROPPED_PREVIEW' || uiState === 'RECOGNIZING' || uiState === 'RESULT') && croppedImage && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Dedicated Cropped Preview Box */}
          <div
            style={{
              background: 'rgba(0, 0, 0, 0.5)',
              border: '2px solid rgba(6, 182, 212, 0.4)',
              borderRadius: 'var(--radius-md)',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Eye size={18} color="var(--accent-cyan)" />
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--accent-cyan)' }}>
                  CROPPED IMAGE TO BE RECOGNIZED
                </span>
              </div>
              <span className="badge badge-info" style={{ fontSize: '0.75rem' }}>
                Exact Output Transmitted to AI
              </span>
            </div>

            {/* Rendered Cropped Image */}
            <div
              style={{
                maxWidth: '100%',
                maxHeight: '260px',
                padding: '12px',
                background: '#0d1117',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={croppedImage}
                alt="Final Cropped Preview"
                style={{
                  maxWidth: '100%',
                  maxHeight: '220px',
                  objectFit: 'contain',
                  borderRadius: '4px',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)',
                }}
              />
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              ✓ Confirm all intended digits (e.g. <strong>123</strong>, <strong>23679</strong>) are visibly present and unclipped before recognition.
            </p>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={cropAgain}
                disabled={loading || uiState === 'RECOGNIZING'}
                className="btn btn-secondary"
                style={{ padding: '9px 16px', fontSize: '0.85rem' }}
                id="btn-crop-again"
              >
                <Crop size={16} />
                <span>Crop Again</span>
              </button>
              <button
                onClick={retakePhoto}
                disabled={loading || uiState === 'RECOGNIZING'}
                className="btn btn-secondary"
                style={{ padding: '9px 16px', fontSize: '0.85rem' }}
                id="btn-retake-photo"
              >
                <RotateCcw size={16} />
                <span>Retake Photo</span>
              </button>
            </div>

            {uiState !== 'RESULT' && (
              <button
                onClick={recognizeCroppedImage}
                disabled={loading || uiState === 'RECOGNIZING'}
                className="btn btn-primary"
                style={{
                  padding: '11px 26px',
                  background: 'linear-gradient(135deg, #06b6d4, #0891b2)',
                  fontSize: '0.95rem',
                }}
                id="btn-recognize-cropped"
              >
                {loading || uiState === 'RECOGNIZING' ? (
                  <>
                    <div
                      className="spin-animation"
                      style={{
                        width: '16px',
                        height: '16px',
                        border: '2px solid #fff',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                      }}
                    />
                    <span>Recognizing Cropped Digits...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    <span>Recognize Cropped Image</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Error Message Banner */}
      {errorMessage && (
        <div
          style={{
            marginTop: '16px',
            background: 'rgba(244, 63, 94, 0.12)',
            border: '1px solid rgba(244, 63, 94, 0.35)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            color: 'var(--accent-rose)',
            fontSize: '0.875rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={20} style={{ flexShrink: 0 }} />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="btn btn-secondary"
            style={{ padding: '4px 10px', fontSize: '0.78rem', flexShrink: 0 }}
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
