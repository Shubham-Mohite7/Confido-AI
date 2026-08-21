'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import gsap from 'gsap';

export function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const toggleTheme = (e: React.MouseEvent) => {
    const isDark = resolvedTheme === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';

    // Fallback if View Transitions API is not supported
    if (!document.startViewTransition) {
      setTheme(nextTheme);
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    
    // Calculate the maximum radius needed to cover the screen
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      setTheme(nextTheme);
    });

    transition.ready.then(() => {
      // Create a dummy object to animate the radius using GSAP
      const obj = { radius: 0 };
      
      document.documentElement.style.setProperty('--theme-x', `${x}px`);
      document.documentElement.style.setProperty('--theme-y', `${y}px`);
      
      // If we're transitioning to dark mode, the clip-path actually reveals the new theme.
      // If transitioning to light mode, it's easier to invert the z-index and clip-path the old theme
      // (which we handle in globals.css based on the .dark class).
      // Here we just animate the radius from 0 to endRadius using GSAP.
      
      gsap.to(obj, {
        radius: endRadius,
        duration: 0.8,
        ease: 'power3.inOut',
        onUpdate: () => {
          document.documentElement.style.setProperty('--theme-radius', `${obj.radius}px`);
        },
        onComplete: () => {
          // Cleanup variables
          document.documentElement.style.removeProperty('--theme-x');
          document.documentElement.style.removeProperty('--theme-y');
          document.documentElement.style.removeProperty('--theme-radius');
        }
      });
    });
  };

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="h-9 w-9 relative rounded-full">
        <Sun className="h-4 w-4" />
      </Button>
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <Button 
      variant="ghost" 
      size="icon" 
      className="h-9 w-9 relative rounded-full overflow-hidden transition-colors"
      onClick={toggleTheme}
    >
      <div className="relative w-full h-full flex items-center justify-center">
        <Sun className={`absolute h-4 w-4 transition-all duration-500 ${isDark ? 'rotate-90 opacity-0 scale-50' : 'rotate-0 opacity-100 scale-100'}`} />
        <Moon className={`absolute h-4 w-4 transition-all duration-500 ${isDark ? 'rotate-0 opacity-100 scale-100' : '-rotate-90 opacity-0 scale-50'}`} />
      </div>
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}
