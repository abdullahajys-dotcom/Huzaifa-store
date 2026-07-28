import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, ArrowRight, Sparkles, ShieldCheck, Truck, Clock } from 'lucide-react';
import { Product } from '../types';

interface HeroSectionProps {
  featuredProducts: Product[];
  onShopNowClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  featuredProducts,
  onShopNowClick
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Fallback slides if featured list is small
  const slides = featuredProducts.length > 0 ? featuredProducts : [
    {
      id: 'hero-1',
      name: 'Smart Accessories & Luxury Electronics',
      short_description: 'Discover high quality bluetooth audio, smartwatches, and premium gadgets with express delivery across Pakistan.',
      image_url: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=80',
      final_price: 3999,
      price: 4999,
      discount_percent: 20,
      category: 'Top Rated'
    }
  ];

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[currentIndex];

  return (
    <section id="home" className="relative overflow-hidden bg-gradient-to-b from-emerald-50/60 via-white to-slate-50 py-12 md:py-20 border-b border-slate-100">
      
      {/* Background Subtle Gradient Blobs */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-200/30 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-amber-200/20 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Text Content */}
          <div className="lg:col-span-7 space-y-6 text-left">
            
            {/* Top Badge */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/90 text-emerald-800 text-xs font-extrabold tracking-wide uppercase border border-emerald-200/70"
            >
              <Sparkles className="w-4 h-4 text-emerald-600 animate-spin" style={{ animationDuration: '6s' }} />
              <span>Official Huzaifa Store Collection</span>
            </motion.div>

            {/* Title with Urdu Calligraphy Accent */}
            <motion.div
              key={`text-${currentSlide.id}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-3"
            >
              <h1 className="text-3xl sm:text-5xl xl:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                {currentSlide.name}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 font-medium max-w-2xl leading-relaxed">
                {currentSlide.short_description || currentSlide.description}
              </p>
            </motion.div>

            {/* Price & CTA Row */}
            <div className="pt-2 flex flex-wrap items-center gap-6">
              
              {/* Dynamic Price Display */}
              <div className="flex items-baseline gap-3 bg-white px-5 py-3 rounded-2xl shadow-sm border border-emerald-100">
                <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
                  ₨ {currentSlide.final_price.toLocaleString()} PKR
                </span>
                {currentSlide.discount_percent > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-400 line-through">
                      ₨ {currentSlide.price.toLocaleString()}
                    </span>
                    <span className="bg-red-500 text-white text-xs font-black px-2 py-0.5 rounded-full">
                      {currentSlide.discount_percent}% OFF
                    </span>
                  </div>
                )}
              </div>

              {/* Shop Now Action Button */}
              <button
                onClick={onShopNowClick}
                className="inline-flex items-center gap-3 px-8 py-4 bg-emerald-700 hover:bg-emerald-800 text-white text-base font-bold rounded-2xl shadow-lg hover:shadow-xl hover:shadow-emerald-900/20 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <ShoppingBag className="w-5 h-5" />
                <span>Shop Now</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            {/* Trust Markers Bar */}
            <div className="pt-6 grid grid-cols-3 gap-3 border-t border-slate-200/70 text-xs sm:text-sm font-bold text-slate-700">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <Truck className="w-4 h-4" />
                </div>
                <span>Fast Pakistan Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span>100% Guaranteed</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <Clock className="w-4 h-4" />
                </div>
                <span>24/7 WhatsApp Support</span>
              </div>
            </div>

          </div>

          {/* Right Image Slider Frame */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            
            {/* Soft backdrop glow card */}
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 to-amber-500/10 rounded-3xl blur-2xl transform scale-95" />

            <div className="relative w-full aspect-4/3 sm:aspect-square max-w-md mx-auto rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-white group">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentSlide.id}
                  src={currentSlide.image_url}
                  alt={currentSlide.name}
                  initial={{ opacity: 0, scale: 1.1, x: 30 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9, x: -30 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </AnimatePresence>

              {/* Glassmorphism Slide Badge */}
              <div className="absolute top-4 left-4 backdrop-blur-md bg-white/90 px-3.5 py-1.5 rounded-full border border-white/60 shadow-md flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span className="text-xs font-extrabold text-slate-800">
                  {currentSlide.category || 'Featured'}
                </span>
              </div>

              {/* Carousel Indicators Dots */}
              {slides.length > 1 && (
                <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-2 z-10">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-2.5 rounded-full transition-all duration-300 ${
                        idx === currentIndex
                          ? 'w-8 bg-emerald-600 shadow-md'
                          : 'w-2.5 bg-white/80 hover:bg-white'
                      }`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};
