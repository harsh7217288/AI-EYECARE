import React, { useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { PixelFrameInput, Point, PupilGeometry } from '../../services/ipdPipeline/types';
import { assessScaleCalibration } from '../../services/ipdPipeline/scaleCalibration';

interface Props {
  imageUrl: string;
  frame: PixelFrameInput;
  geometry: PupilGeometry;
  onConfirm: (pixelsPerMm: number) => void;
  /** Called when a marker moves, so an earlier result is not left on screen. */
  onAdjust: () => void;
}

/** Draggable (and arrow-key nudgeable) markers for the card's two short edges. */
export function CardCalibrator({ imageUrl, frame, geometry, onConfirm, onAdjust }: Props) {
  const { width, height } = frame;
  // Auto-detection mistook facial features for card edges, so markers are placed by hand.
  const [suggested] = useState<[Point, Point] | null>(null);
  // Default positions are deliberately arbitrary so they are never mistaken for a detection.
  const [points, setPoints] = useState<[Point, Point]>(
    () =>
      suggested ?? [
        { x: width * 0.15, y: height * 0.7 },
        { x: width * 0.85, y: height * 0.7 },
      ]
  );
  const [moved, setMoved] = useState<[boolean, boolean]>([false, false]);
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const move = (index: number, p: Point) => {
    onAdjust();
    const clamped = {
      x: Math.min(width, Math.max(0, p.x)),
      y: Math.min(height, Math.max(0, p.y)),
    };
    setPoints((prev) => (index === 0 ? [clamped, prev[1]] : [prev[0], clamped]));
    setMoved((prev) => (index === 0 ? [true, prev[1]] : [prev[0], true]));
  };

  const toImage = (e: React.PointerEvent): Point => {
    const box = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) / box.width) * width,
      y: ((e.clientY - box.top) / box.height) * height,
    };
  };

  const scale = assessScaleCalibration(points[0], points[1]);
  const ready = scale.status === 'calibrated' && (suggested !== null || (moved[0] && moved[1]));
  const unit = width / 360;

  return (
    <div className="space-y-3">
      <p className="text-sm text-[#2D4047]">
        {suggested
          ? 'Card edges were estimated. Check that each line sits exactly on a short edge of the card.'
          : 'Drag each line onto one short edge of the card.'}{' '}
        You can also select a marker and use the arrow keys.
      </p>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto rounded-xl border border-[#DDE5E4] touch-none select-none"
        onPointerMove={(e) => active !== null && move(active, toImage(e))}
        onPointerUp={() => setActive(null)}
        onPointerCancel={() => setActive(null)}
      >
        <image href={imageUrl} width={width} height={height} />
        {[geometry.rightPupil, geometry.leftPupil].map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3 * unit} fill="#35E0C0" />
        ))}
        <line
          x1={points[0].x} y1={points[0].y} x2={points[1].x} y2={points[1].y}
          stroke="#FFC247" strokeWidth={unit} strokeDasharray={`${4 * unit}`}
        />
        {points.map((p, i) => (
          <g
            key={i}
            tabIndex={0}
            role="button"
            aria-label={`${i === 0 ? 'First' : 'Second'} card edge marker`}
            className="cursor-grab"
            onPointerDown={(e) => {
              svgRef.current?.setPointerCapture(e.pointerId);
              setActive(i);
            }}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 10 : 1;
              const delta: Record<string, [number, number]> = {
                ArrowLeft: [-step, 0], ArrowRight: [step, 0],
                ArrowUp: [0, -step], ArrowDown: [0, step],
              };
              const d = delta[e.key];
              if (!d) return;
              e.preventDefault();
              move(i, { x: p.x + d[0], y: p.y + d[1] });
            }}
          >
            <circle cx={p.x} cy={p.y} r={24 * unit} fill="transparent" />
            <line x1={p.x} y1={p.y - 30 * unit} x2={p.x} y2={p.y + 30 * unit} stroke="#FFC247" strokeWidth={1.5 * unit} />
            <circle cx={p.x} cy={p.y + 30 * unit} r={8 * unit} fill="#FFC247" />
          </g>
        ))}
      </svg>
      <Button size="lg" disabled={!ready} onClick={() => onConfirm(scale.pixelsPerMm!)} className="w-full">
        Confirm card edges and calculate
      </Button>
    </div>
  );
}
