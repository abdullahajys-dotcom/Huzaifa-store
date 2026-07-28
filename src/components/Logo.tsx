import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Logo: React.FC<LogoProps> = ({ 
  className = '', 
  showText = true, 
  size = 'md' 
}) => {
  const sizeMap = {
    sm: 'h-8 w-8',
    md: 'h-11 w-11',
    lg: 'h-16 w-16',
    xl: 'h-24 w-24'
  };

  const textMap = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-4xl'
  };

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Shopping Cart Icon with Heart Swirl + Green Banner */}
      <div className={`relative flex items-center justify-center ${sizeMap[size]}`}>
        <img 
          src="/logo.svg" 
          alt="Huzaifa Store Logo" 
          className="w-full h-full object-contain drop-shadow-sm"
        />
      </div>

      {showText && (
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5">
            <span className={`font-extrabold tracking-tight text-slate-900 ${textMap[size]}`}>
              Huzaifa<span className="text-emerald-700">Store</span>
            </span>
          </div>
          <div className="font-['Amiri'] leading-none text-xs sm:text-sm font-bold flex items-center gap-1.5 -mt-0.5" dir="ltr">
            <span className="text-amber-500">حذیفہ</span>
            <span className="text-red-600">سٹور</span>
          </div>
        </div>
      )}
    </div>
  );
};
