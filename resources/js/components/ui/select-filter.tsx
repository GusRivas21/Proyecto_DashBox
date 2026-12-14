import { cn } from '@/lib/utils';
import { forwardRef, SelectHTMLAttributes } from 'react';

interface SelectFilterProps extends SelectHTMLAttributes<HTMLSelectElement> {
    value: string;
    onValueChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    label?: string;
    error?: string;
    children?: React.ReactNode;
}

export const SelectFilter = forwardRef<HTMLSelectElement, SelectFilterProps>(
    ({ value, onValueChange, placeholder, className, disabled, label, error, id, children, ...props }, ref) => {
        return (
            <div className="grid gap-1.5">
                {label && (
                    <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
                        {label}
                    </label>
                )}
                <select
                    ref={ref}
                    id={id}
                    value={value}
                    onChange={(e) => onValueChange(e.target.value)}
                    disabled={disabled}
                    className={cn(
                        'h-9 w-full rounded-md border bg-transparent px-3 text-sm',
                        'bg-white dark:bg-slate-900',
                        'text-[#10242F] dark:text-white',
                        'placeholder:text-muted-foreground',
                        'focus:outline-none focus:ring-2 focus:ring-[#1B6272]/20 focus:border-[#1B6272]',
                        'disabled:cursor-not-allowed disabled:opacity-50',
                        error && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
                        className
                    )}
                    {...props}
                >
                    {placeholder && (
                        <option value="" disabled>
                            {placeholder}
                        </option>
                    )}
                    {children}
                </select>
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>
        );
    }
);

SelectFilter.displayName = 'SelectFilter';