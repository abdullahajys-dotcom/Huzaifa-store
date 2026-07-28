import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, MessageCircle, CheckCircle2, ShieldAlert, Sparkles, Layers } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const isOutOfStock = product.quantity_available <= 0;

  // WhatsApp Order Handler - Directly opens WhatsApp on same tab/app
  const handleBuyOnWhatsApp = () => {
    if (isOutOfStock) return;

    const formattedMessage = `Hello Huzaifa Store,\n\nI want to buy this product.\n\nProduct Name:\n${product.name}\n\nPrice:\n${product.final_price.toLocaleString()} PKR\n\nPlease provide more information.`;
    const whatsappUrl = `https://wa.me/923158905707?text=${encodeURIComponent(formattedMessage)}`;

    // Open directly without target="_blank"
    window.location.href = whatsappUrl;
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className={`group relative flex flex-col bg-white rounded-3xl overflow-hidden border ${
        isOutOfStock ? 'border-slate-200 opacity-90' : 'border-slate-200/80 hover:border-emerald-300'
      } shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all duration-300`}
    >
      {/* Top Image Box */}
      <div className="relative aspect-4/3 w-full bg-slate-100 overflow-hidden">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Top Badges Row */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          {/* Discount Badge */}
          {product.discount_percent > 0 ? (
            <span className="bg-red-600 text-white font-black text-xs px-3 py-1 rounded-full shadow-md uppercase tracking-wider">
              {product.discount_percent}% OFF
            </span>
          ) : <div />}

          {/* Featured or Category Badge */}
          {product.is_featured && (
            <span className="bg-amber-400 text-slate-900 font-extrabold text-[11px] px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Featured
            </span>
          )}
        </div>

        {/* Stock Badge */}
        <div className="absolute bottom-3 left-3">
          {isOutOfStock ? (
            <span className="bg-red-600/90 text-white font-black text-[11px] px-3 py-1 rounded-full backdrop-blur-md shadow-md flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              Out Of Stock
            </span>
          ) : (
            <span className="bg-emerald-950/80 text-emerald-300 font-bold text-[11px] px-3 py-1 rounded-full backdrop-blur-md shadow-md border border-emerald-500/30 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {product.quantity_available} Pieces Left
            </span>
          )}
        </div>
      </div>

      {/* Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          {/* Category Tag */}
          <span className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase bg-emerald-50 px-2.5 py-0.5 rounded-md inline-block mb-1.5">
            {product.category || 'General'}
          </span>

          {/* Product Name */}
          <h3 className="text-base sm:text-lg font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-emerald-700 transition-colors">
            {product.name}
          </h3>

          {/* Short Description */}
          {product.short_description && (
            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
              {product.short_description}
            </p>
          )}
        </div>

        {/* Pricing Row */}
        <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400">Price (PKR)</div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                ₨ {product.final_price.toLocaleString()}
              </span>
              {product.discount_percent > 0 && (
                <span className="text-xs text-slate-400 line-through font-semibold">
                  ₨ {product.price.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons: View Details & Buy on WhatsApp */}
        <div className="space-y-2 pt-1">
          {/* Buy on WhatsApp Button */}
          <button
            onClick={handleBuyOnWhatsApp}
            disabled={isOutOfStock}
            className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all shadow-sm ${
              isOutOfStock
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                : 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-emerald-700/20 hover:shadow-md'
            }`}
          >
            <MessageCircle className="w-4 h-4 fill-current" />
            <span>{isOutOfStock ? 'Out Of Stock' : 'Buy on WhatsApp'}</span>
          </button>

          {/* View Details Accordion Trigger */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full py-2 px-3 rounded-lg text-xs font-bold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/70 transition-colors flex items-center justify-center gap-1.5"
          >
            <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-emerald-600" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>
        </div>

        {/* Expandable Details Drawer */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden border-t border-slate-100 pt-3 space-y-3 text-xs text-slate-600 bg-slate-50/80 -mx-5 -mb-5 p-5 rounded-b-3xl"
            >
              {/* Full Description */}
              <div>
                <h4 className="font-extrabold text-slate-800 mb-1 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  Description
                </h4>
                <p className="leading-relaxed text-slate-600">
                  {product.description || product.short_description || 'High quality product carefully curated by Huzaifa Store.'}
                </p>
              </div>

              {/* Key Features */}
              {product.features && product.features.length > 0 && (
                <div>
                  <h4 className="font-extrabold text-slate-800 mb-1">Key Features</h4>
                  <ul className="space-y-1">
                    {product.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Specifications Table */}
              {product.specifications && Object.keys(product.specifications).length > 0 && (
                <div>
                  <h4 className="font-extrabold text-slate-800 mb-1">Specifications</h4>
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 divide-y divide-slate-100">
                    {Object.entries(product.specifications).map(([key, val]) => (
                      <div key={key} className="py-1 flex justify-between gap-2">
                        <span className="font-semibold text-slate-500">{key}:</span>
                        <span className="font-bold text-slate-800 text-right">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Availability Status */}
              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                <span className="font-semibold text-slate-500">Availability:</span>
                <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                  isOutOfStock ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {isOutOfStock ? 'Out Of Stock' : `${product.quantity_available} Pieces Available`}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </motion.div>
  );
};
