import React, { useState } from 'react';
import { ShoppingBag, Lock, Menu, X, PhoneCall, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';
import { AdminSession } from '../types';

interface HeaderProps {
  onOpenAdmin: () => void;
  adminSession: AdminSession | null;
  onLogoutAdmin: () => void;
  productCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAdmin,
  adminSession,
  onLogoutAdmin,
  productCount
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/85 border-b border-emerald-100/80 shadow-xs transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Logo & Name */}
        <a 
          href="#home" 
          onClick={(e) => { e.preventDefault(); scrollToSection('home'); }}
          className="hover:opacity-90 transition-opacity"
        >
          <Logo size="md" />
        </a>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-700">
          <a
            href="#home"
            onClick={(e) => { e.preventDefault(); scrollToSection('home'); }}
            className="hover:text-emerald-700 transition-colors py-1 relative group"
          >
            Home
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-emerald-600 transition-all duration-300 group-hover:w-full"></span>
          </a>
          <a
            href="#products"
            onClick={(e) => { e.preventDefault(); scrollToSection('products'); }}
            className="hover:text-emerald-700 transition-colors py-1 relative group flex items-center gap-1.5"
          >
            Products
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {productCount}
            </span>
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-emerald-600 transition-all duration-300 group-hover:w-full"></span>
          </a>
          <a
            href="#contact"
            onClick={(e) => { e.preventDefault(); scrollToSection('contact'); }}
            className="hover:text-emerald-700 transition-colors py-1 relative group"
          >
            Contact
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-emerald-600 transition-all duration-300 group-hover:w-full"></span>
          </a>
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-4">
          {/* WhatsApp Direct Header Call */}
          <a
            href="https://wa.me/923158905707?text=Hello%20Huzaifa%20Store%2C%20I%20want%20to%20inquire%20about%20your%20products."
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-full border border-emerald-200/80 transition-all shadow-2xs"
          >
            <PhoneCall className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            <span>+92 315 8905707</span>
          </a>

          {/* Login / Dashboard Button */}
          {adminSession?.isLoggedIn ? (
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenAdmin}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full text-xs font-bold shadow-sm transition-all"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span>Dashboard</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-1.5 px-3.5 py-2 text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 rounded-full text-xs font-semibold transition-all border border-slate-200/80"
              title="Login"
            >
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>Login</span>
            </button>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex md:hidden items-center gap-2">
          {adminSession?.isLoggedIn && (
            <button
              onClick={onOpenAdmin}
              className="p-2 text-emerald-700 bg-emerald-50 rounded-full border border-emerald-200"
            >
              <ShieldCheck className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-emerald-100 bg-white/95 backdrop-blur-lg px-4 pt-4 pb-6 space-y-3 shadow-lg">
          <a
            href="#home"
            onClick={(e) => { e.preventDefault(); scrollToSection('home'); }}
            className="block px-4 py-2.5 rounded-xl font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"
          >
            Home
          </a>
          <a
            href="#products"
            onClick={(e) => { e.preventDefault(); scrollToSection('products'); }}
            className="flex items-center justify-between px-4 py-2.5 rounded-xl font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <span>Products</span>
            <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-extrabold">
              {productCount} Items
            </span>
          </a>
          <a
            href="#contact"
            onClick={(e) => { e.preventDefault(); scrollToSection('contact'); }}
            className="block px-4 py-2.5 rounded-xl font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"
          >
            Contact & Support
          </a>

          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <a
              href="https://wa.me/923158905707?text=Hello%20Huzaifa%20Store%2C%20I%20want%20to%20inquire%20about%20your%20products."
              className="flex items-center justify-center gap-2 py-3 bg-emerald-600 text-white font-bold rounded-xl text-sm shadow-sm"
            >
              <PhoneCall className="w-4 h-4" />
              <span>WhatsApp: +92 315 8905707</span>
            </a>

            {!adminSession?.isLoggedIn ? (
              <button
                onClick={() => { setMobileMenuOpen(false); onOpenAdmin(); }}
                className="flex items-center justify-center gap-2 py-2.5 bg-slate-100 text-slate-700 font-semibold rounded-xl text-sm border border-slate-200"
              >
                <Lock className="w-4 h-4" />
                <span>Login</span>
              </button>
            ) : (
              <button
                onClick={() => { setMobileMenuOpen(false); onOpenAdmin(); }}
                className="flex items-center justify-center gap-2 py-2.5 bg-emerald-800 text-white font-semibold rounded-xl text-sm"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span>Open Dashboard</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
