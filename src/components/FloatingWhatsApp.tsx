import React from 'react';
import { MessageCircle } from 'lucide-react';

export const FloatingWhatsApp: React.FC = () => {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const message = encodeURIComponent('Hello Huzaifa Store,\n\nI want to inquire about your products.');
    const whatsappUrl = `https://wa.me/923158905707?text=${message}`;
    
    // Open WhatsApp directly without opening a new tab
    window.location.href = whatsappUrl;
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-center group">
      
      {/* Tooltip Label */}
      <span className="hidden sm:inline-block mr-3 px-3.5 py-1.5 bg-slate-900 text-white font-extrabold text-xs rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0 pointer-events-none">
        Chat on WhatsApp (+92 315 8905707)
      </span>

      {/* Floating Pulse Button */}
      <a
        href="https://wa.me/923158905707"
        onClick={handleClick}
        className="relative flex items-center justify-center w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl shadow-emerald-950/20 transform hover:scale-110 active:scale-95 transition-all duration-300"
        aria-label="Direct WhatsApp Chat"
      >
        {/* Animated Pulse Rings */}
        <span className="absolute -inset-1 rounded-full bg-emerald-500/40 animate-ping pointer-events-none" style={{ animationDuration: '3s' }}></span>
        <span className="absolute -inset-2 rounded-full bg-emerald-400/20 pointer-events-none"></span>

        {/* WhatsApp Icon */}
        <MessageCircle className="w-7 h-7 fill-white stroke-none relative z-10" />
      </a>

    </div>
  );
};
