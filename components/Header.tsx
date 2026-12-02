import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';

interface HeaderProps {
  title: string;
  showBackButton?: boolean;
  backTo?: string;
}

const BackArrowIcon: React.FC = () => {
  const { language } = useTranslation();
  const isRTL = language === 'ar';

  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
      {isRTL ? (
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
      )}
    </svg>
  );
};


const Header: React.FC<HeaderProps> = ({ title, showBackButton = false, backTo = '..' }) => {
  const navigate = useNavigate();
  const { t, language } = useTranslation();

  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLHeadingElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && textRef.current) {
        // give it a bit of a buffer, scrollWidth > clientWidth means it's overflowing
        const isCurrentlyOverflowing = textRef.current.scrollWidth > containerRef.current.clientWidth + 2; 
        setIsOverflowing(isCurrentlyOverflowing);
        if (isCurrentlyOverflowing) {
            const extraWidth = textRef.current.scrollWidth - containerRef.current.clientWidth + 30; // 30px buffer
            textRef.current.style.setProperty('--scroll-amount', `${extraWidth}px`);
        } else {
            textRef.current.style.removeProperty('--scroll-amount');
        }
      }
    };

    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [title]);

  return (
    <header className="topbar -mx-4 flex items-center justify-between px-4 py-3 mb-4">
      <div className="flex-none w-12 flex justify-start">
        {showBackButton && (
          <button
            onClick={() => navigate(backTo)}
            className="icon-btn bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
            aria-label={t('header.back')}
          >
            <BackArrowIcon />
          </button>
        )}
      </div>

      <div ref={containerRef} className="flex-grow px-2 overflow-hidden flex justify-center items-center">
        <h1 
            ref={textRef} 
            className={`font-display text-xl md:text-2xl font-bold text-slate-950 dark:text-white whitespace-nowrap ${isOverflowing ? (language === 'ar' ? 'scrolling-title-rtl' : 'scrolling-title-ltr') : 'truncate'}`}
        >
          {title}
        </h1>
      </div>

      <div className="flex-none w-12"></div>
    </header>
  );
};

export default Header;