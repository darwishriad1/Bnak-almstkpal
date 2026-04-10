import React from 'react';
import { motion } from 'motion/react';

interface LogoProps {
  className?: string;
  animated?: boolean;
}

export default function Logo({ className = "w-12 h-12", animated = false }: LogoProps) {
  const leftFace = "M18 34 L48 51.5 L48 86.5 L18 69 Z";
  const rightFace = "M52 51.5 L82 34 L82 69 L52 86.5 Z";
  const topFace = "M50 12 L82 30.5 L50 48 L18 30.5 Z";

  return (
    <div className={className}>
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-xl">
        <defs>
          <linearGradient id="leftFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id="rightFaceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#064E3B" />
          </linearGradient>
          <linearGradient id="topFaceGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>
        
        {animated ? (
          <>
            <motion.path 
              initial={{ opacity: 0, x: -20, y: 10 }} 
              animate={{ opacity: 1, x: 0, y: 0 }} 
              transition={{ duration: 0.8, ease: "easeOut" }}
              d={leftFace} fill="url(#leftFaceGrad)" 
            />
            <motion.path 
              initial={{ opacity: 0, x: 20, y: 10 }} 
              animate={{ opacity: 1, x: 0, y: 0 }} 
              transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              d={rightFace} fill="url(#rightFaceGrad)" 
            />
            <motion.path 
              initial={{ opacity: 0, y: -20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
              d={topFace} fill="url(#topFaceGrad)" 
            />
          </>
        ) : (
          <>
            <path d={leftFace} fill="url(#leftFaceGrad)" />
            <path d={rightFace} fill="url(#rightFaceGrad)" />
            <path d={topFace} fill="url(#topFaceGrad)" />
          </>
        )}
      </svg>
    </div>
  );
}
