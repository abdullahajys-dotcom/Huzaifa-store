import React from 'react';
import { Mail, Phone, MapPin, Heart, ShieldCheck, ArrowUp } from 'lucide-react';
import { Logo } from './Logo';

export const Footer: React.FC = () => {
  const handleContactDeveloper = () => {
    window.location.href = 'mailto:abdullahajys@gmail.com?subject=Inquiry%20from%20Huzaifa%20Store%20Website';
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="contact" className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Top Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Brand & About */}
          <div className="md:col-span-5 space-y-4">
            <div className="bg-white/10 p-3 rounded-2xl inline-block backdrop-blur-md">
              <Logo size="md" />
            </div>
            <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-sm">
              Huzaifa Store is Pakistan’s premier online store offering high quality electronics, smartwatches, luxury fashion, and home accessories with guaranteed fast delivery.
            </p>
            <div className="flex items-center gap-3 text-xs text-emerald-400 font-bold pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Verified Direct WhatsApp Ordering (+92 315 8905707)</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-sm font-extrabold text-white tracking-wide uppercase">Quick Navigation</h4>
            <ul className="space-y-2 text-xs font-semibold text-slate-400">
              <li>
                <a href="#home" className="hover:text-emerald-400 transition-colors">Home Page</a>
              </li>
              <li>
                <a href="#products" className="hover:text-emerald-400 transition-colors">Featured Products</a>
              </li>
              <li>
                <a href="https://wa.me/923158905707" className="hover:text-emerald-400 transition-colors">Order on WhatsApp</a>
              </li>
            </ul>
          </div>

          {/* Developer Contact & Platform Info */}
          <div className="md:col-span-4 space-y-4 bg-slate-800/60 p-6 rounded-3xl border border-slate-700/60">
            <h4 className="text-sm font-extrabold text-white tracking-wide uppercase">Engineering & Support</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Designed & Developed by Yousafzai Developer. Need custom website development or technical assistance?
            </p>

            {/* Contact Developer Button (No raw email text displayed) */}
            <button
              onClick={handleContactDeveloper}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <Mail className="w-4 h-4" />
              <span>Contact Developer</span>
            </button>
          </div>

        </div>

        {/* Bottom Credits & Copyright Bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold text-slate-400">
          
          <div className="flex flex-wrap items-center gap-2 text-center sm:text-left">
            <span>© {new Date().getFullYear()} Huzaifa Store. All Rights Reserved.</span>
            <span className="hidden sm:inline">•</span>
            <span className="text-emerald-400">Powered By NextBD</span>
            <span>•</span>
            <span className="text-amber-400">Yousafzai Developer</span>
          </div>

          <button
            onClick={scrollToTop}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1 text-[11px]"
          >
            <span>Back to top</span>
            <ArrowUp className="w-4 h-4 text-emerald-400" />
          </button>

        </div>

      </div>
    </footer>
  );
};
