import { Check } from 'lucide-react';
import { CLIENT_COLORS } from '@/types';
import { cn } from '@/lib/utils';

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CLIENT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className="flex h-6 w-6 items-center justify-center rounded-full ring-offset-2 transition-transform hover:scale-110"
          style={{ backgroundColor: color, boxShadow: value === color ? `0 0 0 2px hsl(var(--background)), 0 0 0 4px ${color}` : undefined }}
        >
          {value === color && <Check className="h-3.5 w-3.5 text-white" />}
        </button>
      ))}
    </div>
  );
}

export function ColorDot({ color, className }: { color: string; className?: string }) {
  return <span className={cn('inline-block h-2.5 w-2.5 rounded-full', className)} style={{ backgroundColor: color }} />;
}
