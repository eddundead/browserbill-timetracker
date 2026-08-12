import { useEffect, useState } from 'react';

export interface ChartColors {
  grid: string;
  axis: string;
  primary: string;
  palette: string[];
}

function readVar(varName: string): string {
  const probe = document.createElement('div');
  probe.style.color = `hsl(var(${varName}))`;
  probe.style.position = 'absolute';
  probe.style.opacity = '0';
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

function computeColors(): ChartColors {
  return {
    grid: readVar('--border'),
    axis: readVar('--muted-foreground'),
    primary: readVar('--primary'),
    palette: ['#1a73e8', '#e8710a', '#188038', '#9334e6', '#d93025', '#12a4af', '#e37400', '#3949ab'],
  };
}

export function useChartColors(): ChartColors {
  const [colors, setColors] = useState<ChartColors>(() => computeColors());

  useEffect(() => {
    const update = () => setColors(computeColors());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return colors;
}
