import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { ResilientImage } from '../components/ui/ResilientImage';
import { ASSET_IMAGES } from '../data/mockData';
import {
  aggregateMeasurements,
  computeFrameIpd,
  createSimulatedIpdDemo,
  runIpdMeasurementPipeline,
} from '../services/ipdPipeline/measurementCalculator';
import { CardCalibrator } from '../components/ipd/CardCalibrator';
import { detectEyeRegions } from '../services/ipdPipeline/eyeRegionDetection';
import { detectFaceRegion } from '../services/ipdPipeline/faceDetection';
import { localizePupilCentres } from '../services/ipdPipeline/pupilLocalization';
import { analyzeFrameQuality } from '../services/ipdPipeline/qualityAssessment';
import { crossCheckIris } from '../services/ipdPipeline/scaleCalibration';
import {
  IpdAggregateResult,
  IpdPipelineOutcome,
  PixelFrameInput,
  PupilGeometry,
} from '../services/ipdPipeline/types';
import { IpdDemoMeasurement } from '../types/eyecare';

type CameraFlowState =
  | 'intro'
  | 'pre_permission'
  | 'requesting'
  | 'live'
  | 'captured'
  | 'denied'
  | 'unavailable';

export default function IpdExperimentPage() {
  const [flowState, setFlowState] = useState<CameraFlowState>('intro');
  const [cameraError, setCameraError] = useState<string>('');
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string>('');
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [pipelineOutcome, setPipelineOutcome] = useState<IpdPipelineOutcome | null>(
    null
  );

  const [demoModeEnabled, setDemoModeEnabled] = useState<boolean>(false);
  const [simulatedResult, setSimulatedResult] = useState<IpdDemoMeasurement | null>(
    null
  );

  const [reference, setReference] = useState<{ url: string; frame: PixelFrameInput } | null>(null);
  const [extraFrames, setExtraFrames] = useState<PupilGeometry[]>([]);
  const [result, setResult] = useState<IpdAggregateResult | null>(null);
  const [resultNote, setResultNote] = useState<string>('');
  const [irisWarning, setIrisWarning] = useState<string>('');
  const [liveHint, setLiveHint] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (capturedPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(capturedPreviewUrl);
      }
    };
  }, [capturedPreviewUrl]);

  const resetMeasurement = () => {
    setReference(null);
    setExtraFrames([]);
    setResult(null);
    setResultNote('');
    setIrisWarning('');
  };

  // Live alignment feedback while the camera preview is running.
  useEffect(() => {
    if (flowState !== 'live') return;
    let cancelled = false;
    let timer = 0;
    const probe = document.createElement('canvas');
    setLiveHint('Loading the on-device face model…');
    const tick = async () => {
      const video = videoRef.current;
      const ctx = probe.getContext('2d', { willReadFrequently: true });
      if (video?.videoWidth && ctx) {
        probe.width = 640;
        probe.height = Math.round((640 * video.videoHeight) / video.videoWidth);
        ctx.drawImage(video, 0, 0, probe.width, probe.height);
        const quality = analyzeFrameQuality(
          ctx.getImageData(0, 0, probe.width, probe.height)
        );
        const face = await detectFaceRegion(probe);
        if (cancelled) return;
        const eyes = detectEyeRegions(face);
        setLiveHint(
          !quality.passed
            ? quality.message
            : face.status !== 'detected'
              ? face.message
              : eyes.status === 'located'
                ? 'Lighting OK, head level and centred. Hold the card flat under your nose.'
                : eyes.message
        );
      }
      if (!cancelled) timer = window.setTimeout(tick, 400);
    };
    void tick();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [flowState]);

  const handleConfirmCard = (pixelsPerMm: number) => {
    const geometry = pipelineOutcome?.geometry;
    if (!geometry) return;
    const all = [geometry, ...extraFrames];
    const needed = all.length > 1 ? 2 : 1;
    const aggregate = aggregateMeasurements(
      all.map((g) => computeFrameIpd(g, pixelsPerMm)),
      needed
    );
    setResult(aggregate);
    setIrisWarning(crossCheckIris(geometry.irisDiameterPx, pixelsPerMm) ?? '');
    setResultNote(
      aggregate
        ? ''
        : 'The result was outside 45–80 mm or the frames disagreed. Check that the markers sit on the card edges, or retake.'
    );
  };

  const handleRequestCamera = async () => {
    resetMeasurement();
    setPipelineOutcome(null);
    setCameraError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setFlowState('unavailable');
      setCameraError(
        'Camera capture is not supported in this browser or context. You can upload a front-facing photo below to test image-quality checks, or preview Demonstration Mode.'
      );
      return;
    }

    setFlowState('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setFlowState('live');
      // Attach stream once <video> mounts
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch (err) {
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setFlowState(isDenied ? 'denied' : 'unavailable');
      setCameraError(
        isDenied
          ? 'Camera permission was denied. You can upload a photo manually below to test on-device quality checks, or preview Demonstration Mode.'
          : 'No usable front camera was found on this device. Upload a photo manually below or preview Demonstration Mode.'
      );
    }
  };

  const evaluateCanvasElement = async (
    canvas: HTMLCanvasElement,
    sourceForFace: CanvasImageSource
  ) => {
    setAnalyzing(true);
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      resetMeasurement();
      setReference({
        url: canvas.toDataURL('image/jpeg', 0.92),
        frame: { data: imageData.data, width: imageData.width, height: imageData.height },
      });
      const outcome = await runIpdMeasurementPipeline({
        frame: {
          data: imageData.data,
          width: imageData.width,
          height: imageData.height,
        },
        imageSource: sourceForFace,
      });
      setPipelineOutcome(outcome);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || analyzing) return;

    setAnalyzing(true);
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const shots: HTMLCanvasElement[] = [];
    for (let i = 0; i < 3; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 350));
      const shot = document.createElement('canvas');
      shot.width = width;
      shot.height = height;
      shot.getContext('2d')?.drawImage(video, 0, 0, width, height);
      shots.push(shot);
    }

    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.drawImage(shots[0], 0, 0);
    setCapturedPreviewUrl(canvas.toDataURL('image/jpeg', 0.9));
    stopCamera();
    setFlowState('captured');
    await evaluateCanvasElement(canvas, canvas);
    setAnalyzing(true);

    // The card is marked on the first frame, so later frames must be at the same distance.
    const geometries: PupilGeometry[] = [];
    for (const shot of shots) {
      const eyes = detectEyeRegions(await detectFaceRegion(shot));
      const g = localizePupilCentres(eyes).geometry;
      if (g) geometries.push(g);
    }
    const base = geometries[0];
    setExtraFrames(
      base
        ? geometries
            .slice(1)
            .filter((g) => Math.abs(g.faceWidthPx / base.faceWidthPx - 1) < 0.03)
        : []
    );
    setAnalyzing(false);
  };

  const handleManualPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const readerUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setCapturedPreviewUrl(readerUrl);
      stopCamera();
      setFlowState('captured');
      await evaluateCanvasElement(canvas, img);
    };
    img.src = readerUrl;
    e.target.value = '';
  };

  const handleRetake = () => {
    if (capturedPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(capturedPreviewUrl);
    }
    setCapturedPreviewUrl('');
    setPipelineOutcome(null);
    resetMeasurement();
    void handleRequestCamera();
  };

  const handleTriggerDemoMode = () => {
    setDemoModeEnabled(true);
    setSimulatedResult(createSimulatedIpdDemo());
  };

  return (
    <AppShell mobileTitle="Measure Your IPD" hideBottomNav backTo="/dashboard">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleManualPhotoUpload}
          className="hidden"
          aria-label="Upload front-facing photo for experimental IPD check"
        />

        {/* Header */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0D636A]">
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
            <span>Experimental Feature</span>
            <span aria-hidden="true" className="text-[#9BB8B9]">·</span>
            <span className="text-[#A65E0A]">Not clinically validated</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A]">
            Measure Your IPD
          </h1>
          <p className="text-sm sm:text-[15px] text-[#4A5E64] leading-relaxed max-w-2xl">
            IPD is the distance between the centres of your pupils. It is one of several
            measurements used during eyewear fitting.
          </p>
        </div>

        {/* Experimental Disclaimer */}
        <section
          role="note"
          className="rounded-2xl border border-[#E8CD9A] bg-[#FDF4E5] p-4 sm:p-5 flex items-start gap-3.5"
        >
          <AlertTriangle
            className="w-5 h-5 text-[#A65E0A] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm text-[#3B2608] leading-relaxed space-y-1">
            <p className="font-semibold text-[#8C4F08]">
              Experimental estimate, not a prescription measurement
            </p>
            <p className="text-[13px]">
              Camera measurements cannot account for vertex distance or
              prescription-specific fitting. Because you look at a nearby camera, the
              value is closer to near IPD, which is usually a few millimetres less than
              distance IPD. Have an optician confirm it before ordering prescription lenses.
            </p>
          </div>
        </section>

        {/* Step 1: Intro Overview Card OR Active Camera Guided Workflow */}
        {flowState === 'intro' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <section className="lg:col-span-5 bg-white border border-[#DDE5E4] rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#10242A]">
                How the workflow works
              </h2>
              <div className="rounded-xl overflow-hidden border border-[#DDE5E4] bg-[#EFF3F2] aspect-[4/3]">
                <ResilientImage
                  src={ASSET_IMAGES.ipdCalibrationGuide}
                  alt="Illustration showing frontal camera alignment at eye level with a standard reference card held below the nose"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs text-[#4A5E64] leading-relaxed">
                Hold a bank-card-sized (ID-1) card flat under your nose, level with your
                face. Cover the number and name, or use the blank side.
              </p>
            </section>

            <section className="lg:col-span-7 bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-[#10242A]">
                  How your estimate is made
                </h2>
                <ol className="space-y-2.5 text-sm text-[#2D4047]">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">
                      01
                    </span>
                    <span>
                      <strong className="font-semibold text-[#10242A]">
                        On-device frame & quality check (Active):
                      </strong>{' '}
                      Captures a front-camera or uploaded frame locally and measures
                      lighting brightness, glare clipping, and focus sharpness.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">
                      02
                    </span>
                    <span>
                      <strong className="font-semibold text-[#10242A]">
                        Iris location and card calibration:
                      </strong>{' '}
                      Finds your pupils on this device, then you confirm the card edges to
                      set the millimetre scale.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">
                      03
                    </span>
                    <span>
                      <strong className="font-semibold text-[#10242A]">
                        Demonstration mode (Simulated):
                      </strong>{' '}
                      Explore clearly labelled simulated example measurements separately.
                    </span>
                  </li>
                </ol>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  size="lg"
                  iconLeft={<Camera className="w-4 h-4" />}
                  onClick={() => setFlowState('pre_permission')}
                  className="w-full sm:flex-1"
                >
                  Start Experiment
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  iconLeft={<Ruler className="w-4 h-4" />}
                  onClick={handleTriggerDemoMode}
                  className="w-full sm:w-auto"
                >
                  Demonstration Mode
                </Button>
              </div>
            </section>
          </div>
        ) : (
          <section className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-6 space-y-5">
            {/* Pre-permission privacy & retention explanation */}
            {flowState === 'pre_permission' && (
              <div className="max-w-xl mx-auto py-4 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-semibold text-[#10242A]">
                      Before we access your camera
                    </h2>
                    <p className="text-sm text-[#4A5E64] leading-relaxed">
                      Here is how your front-facing camera is handled during this
                      experiment:
                    </p>
                  </div>
                </div>

                <ul className="space-y-2.5 text-sm text-[#2D4047] bg-[#F7F8F7] border border-[#DDE5E4] rounded-xl p-4">
                  <li>
                    <strong>Why permission is needed:</strong> To preview frontal framing
                    and capture still images for on-device measurement.
                  </li>
                  <li>
                    <strong>On-device processing:</strong> Captured pixels are analysed
                    strictly inside your browser. Your images are never uploaded.
                  </li>
                  <li>
                    <strong>Zero retention:</strong> No photos or video streams are saved
                    to storage or attached to screening records.
                  </li>
                </ul>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    size="lg"
                    iconLeft={<Camera className="w-4 h-4" />}
                    onClick={handleRequestCamera}
                    className="w-full sm:flex-1"
                  >
                    Allow Camera & Continue
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    iconLeft={<Upload className="w-4 h-4" />}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto"
                  >
                    Upload Photo Instead
                  </Button>
                </div>
              </div>
            )}

            {/* Guided Mobile-First Camera Viewport */}
            {flowState !== 'pre_permission' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#10242A]">
                      Guided Alignment Viewport
                    </h2>
                    <p className="text-xs text-[#4A5E64]">
                      Hold camera ~40 cm at eye level, remove glasses, and face even
                      light.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setFlowState('intro');
                    }}
                    className="text-xs font-medium text-[#0D636A] hover:underline cursor-pointer"
                  >
                    Back to overview
                  </button>
                </div>

                <div
                  className={`relative rounded-2xl overflow-hidden border border-[#DDE5E4] bg-[#10242A] aspect-[3/4] sm:aspect-[4/3] max-h-[68dvh] mx-auto items-center justify-center ${
                    flowState === 'captured' && pipelineOutcome?.geometry && !analyzing ? 'hidden' : 'flex'
                  }`}
                >
                  {flowState === 'live' && (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-contain scale-x-[-1]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6"
                      >
                        <div className="w-48 h-60 sm:w-52 sm:h-64 rounded-full border-2 border-dashed border-[#CBE7E8]/85 flex flex-col items-center justify-center gap-8">
                          <div className="flex items-center gap-10">
                            <span className="w-5 h-5 rounded-full border-2 border-[#168C94]" />
                            <span className="w-5 h-5 rounded-full border-2 border-[#168C94]" />
                          </div>
                          <div className="px-3 py-1.5 rounded-md border border-dashed border-white/70 text-[10px] text-white/90 bg-black/25">
                            Hold steady ~40 cm
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {flowState === 'captured' && capturedPreviewUrl && (
                    <img
                      src={capturedPreviewUrl}
                      alt="Captured frame for IPD measurement"
                      className="w-full h-full object-contain"
                    />
                  )}

                  {(flowState === 'requesting' ||
                    flowState === 'denied' ||
                    flowState === 'unavailable') && (
                    <div className="p-6 text-center space-y-3 max-w-sm">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 text-[#CBE7E8] flex items-center justify-center mx-auto">
                        {flowState === 'requesting' ? (
                          <Camera className="w-6 h-6 animate-pulse" aria-hidden="true" />
                        ) : (
                          <CameraOff className="w-6 h-6" aria-hidden="true" />
                        )}
                      </div>
                      <p className="text-sm font-medium text-white">
                        {flowState === 'requesting'
                          ? 'Starting front camera…'
                          : 'Camera unavailable'}
                      </p>
                      {cameraError && (
                        <p className="text-xs text-[#CBE7E8] leading-relaxed">
                          {cameraError}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* One-Handed Bottom Camera Controls */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  {flowState === 'live' && (
                    <>
                      <Button
                        size="lg"
                        iconLeft={<Camera className="w-4 h-4" />}
                        onClick={handleCaptureFrame}
                        loading={analyzing}
                        className="w-full sm:flex-1"
                      >
                        Capture 3 frames
                      </Button>
                      <Button
                        variant="outline"
                        size="lg"
                        iconLeft={<CameraOff className="w-4 h-4" />}
                        onClick={() => {
                          stopCamera();
                          setFlowState('pre_permission');
                        }}
                        className="w-full sm:w-auto"
                      >
                        Stop Camera
                      </Button>
                    </>
                  )}

                  {flowState === 'captured' && (
                    <>
                      <Button
                        size="lg"
                        iconLeft={<RefreshCw className="w-4 h-4" />}
                        onClick={handleRetake}
                        className="w-full sm:flex-1"
                      >
                        Retake with Camera
                      </Button>
                      <Button
                        variant="outline"
                        size="lg"
                        iconLeft={<Upload className="w-4 h-4" />}
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full sm:w-auto"
                      >
                        Upload Another Photo
                      </Button>
                    </>
                  )}

                  {(flowState === 'denied' || flowState === 'unavailable') && (
                    <>
                      <Button
                        size="lg"
                        iconLeft={<Upload className="w-4 h-4" />}
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full sm:flex-1"
                      >
                        Upload Photo Instead
                      </Button>
                      <Button
                        variant="secondary"
                        size="lg"
                        iconLeft={<Ruler className="w-4 h-4" />}
                        onClick={handleTriggerDemoMode}
                        className="w-full sm:w-auto"
                      >
                        Preview Demonstration Mode
                      </Button>
                    </>
                  )}
                </div>

                {flowState === 'live' && (
                  <p role="status" className="text-sm font-medium text-[#0D636A]">
                    {liveHint}
                  </p>
                )}

                {flowState === 'captured' && reference && pipelineOutcome?.geometry && (
                  analyzing ? (
                    <p role="status" className="text-sm text-[#4A5E64]">Reading frames…</p>
                  ) : (
                    <CardCalibrator
                      key={reference.url}
                      imageUrl={reference.url}
                      frame={reference.frame}
                      geometry={pipelineOutcome.geometry}
                      onConfirm={handleConfirmCard}
                      onAdjust={() => {
                        setResult(null);
                        setResultNote('');
                        setIrisWarning('');
                      }}
                    />
                  )
                )}

                {resultNote && (
                  <p role="alert" className="text-sm font-medium text-[#C62828]">{resultNote}</p>
                )}

                {result && (
                  <div aria-live="polite" className="rounded-2xl border border-[#168C94] bg-[#E4F3F3] p-4 sm:p-5 space-y-3">
                    <h3 className="text-base font-semibold text-[#10242A]">
                      Your experimental IPD estimate
                    </h3>
                    <p className="font-mono text-3xl font-semibold text-[#10242A] tabular-nums">
                      {result.binocularMm.toFixed(1)} mm{' '}
                      <span className="text-base">±{result.toleranceMm.toFixed(1)} mm</span>
                    </p>
                    <dl className="grid grid-cols-2 gap-3 text-sm text-[#2D4047]">
                      <div>
                        <dt>Right eye to nose</dt>
                        <dd className="font-mono font-semibold">{result.rightMonocularMm.toFixed(1)} mm</dd>
                      </div>
                      <div>
                        <dt>Left eye to nose</dt>
                        <dd className="font-mono font-semibold">{result.leftMonocularMm.toFixed(1)} mm</dd>
                      </div>
                    </dl>
                    <p className="text-xs text-[#4A5E64]">
                      {result.framesUsed} frame(s) used, {result.framesRejected} rejected, spread{' '}
                      {result.spreadMm.toFixed(1)} mm. The range is indicative, not clinically
                      validated. Confirm with an optician before ordering lenses.
                    </p>
                    {irisWarning && (
                      <p role="alert" className="text-sm font-medium text-[#8C4F08]">{irisWarning}</p>
                    )}
                  </div>
                )}

                {/* Real Pipeline Execution Outcome */}
                {pipelineOutcome && !result && (
                  <div className="rounded-2xl border border-[#DDE5E4] bg-[#F7F8F7] p-4 sm:p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle
                        className="w-5 h-5 text-[#A65E0A] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <h3 className="text-base font-semibold text-[#10242A]">
                          {pipelineOutcome.headline}
                        </h3>
                        <p className="text-sm text-[#4A5E64] leading-relaxed">
                          {pipelineOutcome.explanation}
                        </p>
                      </div>
                    </div>

                    {/* Stage-by-Stage Honest Pipeline Diagnostics */}
                    <div className="space-y-2">
                      {pipelineOutcome.stages.map((st) => (
                        <div
                          key={st.stage}
                          className="rounded-xl bg-white border border-[#DDE5E4] px-3.5 py-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#10242A]">
                              {st.stage}
                            </span>
                            <span
                              className={`font-semibold ${
                                st.status === 'passed'
                                  ? 'text-[#1D7A56]'
                                  : st.status === 'failed'
                                    ? 'text-[#C62828]'
                                    : st.status === 'skipped'
                                      ? 'text-[#697C82]'
                                      : 'text-[#A65E0A]'
                              }`}
                            >
                              {st.status === 'passed'
                                ? 'Passed'
                                : st.status === 'failed'
                                  ? 'Needs retake'
                                  : st.status === 'skipped'
                                    ? 'Skipped'
                                    : st.status === 'calibration_unavailable'
                                      ? 'Calibration unavailable'
                                      : 'Not yet implemented'}
                            </span>
                          </div>
                          <p className="text-[#4A5E64] leading-relaxed">{st.detail}</p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 text-xs text-[#2D4047]">
                      <p className="font-semibold text-[#10242A]">Recommended next steps:</p>
                      <ul className="list-disc pl-5 space-y-1">
                        {pipelineOutcome.recoverySteps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Separate Simulated Demonstration Mode Output */}
        {demoModeEnabled && simulatedResult && (
          <section className="bg-white border-2 border-[#E8CD9A] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EFF3F2]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#A65E0A]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-[#10242A]">
                  Simulated IPD Demonstration Mode
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#C62828]">
                SIMULATED EXAMPLE ONLY · NOT A REAL MEASUREMENT
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-[#FDF4E5] border border-[#E8CD9A] p-4">
                <p className="text-xs text-[#8C4F08]">Binocular IPD (Simulated)</p>
                <p className="font-mono text-2xl font-semibold text-[#10242A] tabular-nums mt-1">
                  {simulatedResult.binocularMm.toFixed(1)} mm
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F8F7] border border-[#DDE5E4] p-4">
                <p className="text-xs text-[#4A5E64]">Left Monocular (Simulated)</p>
                <p className="font-mono text-2xl font-semibold text-[#10242A] tabular-nums mt-1">
                  {simulatedResult.leftHalfMm.toFixed(1)} mm
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F8F7] border border-[#DDE5E4] p-4">
                <p className="text-xs text-[#4A5E64]">Right Monocular (Simulated)</p>
                <p className="font-mono text-2xl font-semibold text-[#10242A] tabular-nums mt-1">
                  {simulatedResult.rightHalfMm.toFixed(1)} mm
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#4A5E64]">
                {simulatedResult.confidenceLabel} · Generated at{' '}
                {simulatedResult.capturedAt}.
              </p>
              <Button
                variant="outline"
                size="md"
                iconLeft={<RefreshCw className="w-4 h-4" />}
                onClick={() => {
                  setDemoModeEnabled(false);
                  setSimulatedResult(null);
                }}
                className="shrink-0"
              >
                Close Demo Preview
              </Button>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
