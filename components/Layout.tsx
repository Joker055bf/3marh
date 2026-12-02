import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

// Each page renders its own Layout, so the enter animation replays on every route change.
const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen text-slate-800 dark:text-slate-200 relative bg-transparent">
      <div className="container mx-auto px-4 pt-3 pb-8 max-w-4xl page-enter">
        {children}
      </div>
    </div>
  );
};

export default Layout;
