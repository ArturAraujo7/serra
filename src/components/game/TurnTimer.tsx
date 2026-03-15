'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface TurnTimerProps {
  expiryTimestamp: number | null;
  totalTimeMs?: number;
}

const TurnTimer: React.FC<TurnTimerProps> = ({ 
  expiryTimestamp, 
  totalTimeMs = 45000 
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    if (!expiryTimestamp) {
      setTimeLeft(0);
      return;
    }

    // Update immediately
    const initialRemaining = Math.max(0, expiryTimestamp - Date.now());
    setTimeLeft(initialRemaining);

    const interval = setInterval(() => {
      const remaining = Math.max(0, expiryTimestamp - Date.now());
      setTimeLeft(remaining);
      
      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 250); // Refresh every 250ms

    return () => clearInterval(interval);
  }, [expiryTimestamp]);

  if (!expiryTimestamp || timeLeft <= 0) {
    return null;
  }

  const progress = timeLeft / totalTimeMs;
  const seconds = Math.ceil(timeLeft / 1000);
  
  // Color transitions based on remaining time
  // Defaulting to currentColor to match the parent's text color (likely black on gold)
  let strokeColor = 'currentColor'; 
  let textColor = '';
  
  if (progress < 0.25) {
    strokeColor = '#b91c1c'; // Darker red for contrast
    textColor = 'text-red-700 animate-pulse';
  } else if (progress < 0.5) {
    strokeColor = '#92400e'; // Brownish/Amber for contrast
    textColor = 'text-amber-900';
  }

  const radius = 10;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative flex items-center justify-center w-6 h-6 ml-1">
      <svg className="w-full h-full -rotate-90 scale-125">
        {/* Background track */}
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="2.5"
        />
        {/* Progress circle */}
        <motion.circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: circumference * (1 - progress) }}
          transition={{ duration: 0.3, ease: "linear" }}
        />
      </svg>
      {/* Digital countdown */}
      <span className={`absolute text-[10px] font-black ${textColor || 'text-current'} font-mono`}>
        {seconds}
      </span>
    </div>
  );
};

export default TurnTimer;
