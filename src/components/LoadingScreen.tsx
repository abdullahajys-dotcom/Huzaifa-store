import React from 'react';
import { motion } from 'motion/react';
import { Logo } from './Logo';

export const LoadingScreen: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/95 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, repeat: Infinity, repeatType: 'reverse' }}
        className="flex flex-col items-center gap-4 p-8 rounded-3xl bg-white shadow-xl border border-emerald-100/80"
      >
        <Logo size="xl" showText={true} />
        
        <div className="flex items-center gap-2 mt-4">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.3s]"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-bounce [animation-delay:-0.15s]"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-bounce"></div>
        </div>
        
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
          Loading Premium Products...
        </p>
      </motion.div>
    </div>
  );
};
