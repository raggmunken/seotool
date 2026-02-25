'use client';

interface ScoreGaugeProps {
  score: number;
  grade: string;
  size?: 'sm' | 'lg';
}

export default function ScoreGauge({ score, grade, size = 'lg' }: ScoreGaugeProps) {
  const radius = size === 'lg' ? 80 : 40;
  const stroke = size === 'lg' ? 10 : 6;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const svgSize = (radius + stroke) * 2;

  const getColor = (score: number) => {
    if (score >= 80) return '#22c55e'; // green
    if (score >= 60) return '#eab308'; // yellow
    if (score >= 40) return '#f97316'; // orange
    return '#ef4444'; // red
  };

  const color = getColor(score);

  return (
    <div className="flex flex-col items-center">
      <svg width={svgSize} height={svgSize} className="transform -rotate-90">
        <circle
          cx={radius + stroke}
          cy={radius + stroke}
          r={radius}
          fill="none"
          stroke="#1e293b"
          strokeWidth={stroke}
        />
        <circle
          cx={radius + stroke}
          cy={radius + stroke}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div
        className="absolute flex flex-col items-center justify-center"
        style={{ width: svgSize, height: svgSize }}
      >
        <span
          className={`font-bold ${size === 'lg' ? 'text-5xl' : 'text-xl'}`}
          style={{ color }}
        >
          {score}
        </span>
        <span className={`text-gray-400 ${size === 'lg' ? 'text-lg' : 'text-xs'}`}>
          {grade}
        </span>
      </div>
    </div>
  );
}
