import { HTMLAttributes } from 'react';

type HeadingSize = 'default' | 'sm';

interface HeadingProps extends HTMLAttributes<HTMLDivElement> {
    title: string;
    description?: string;
    size?: HeadingSize;
}

export default function Heading({ title, description, size = 'default', className = '', ...props }: HeadingProps) {
    const titleClass = size === 'sm'
        ? 'mb-0.5 text-base font-medium'
        : 'text-xl font-semibold tracking-tight';

    return (
        <div className={className} {...props}>
            <h2 className={titleClass}>{title}</h2>
            {description && <p className="text-muted-foreground text-sm">{description}</p>}
        </div>
    );
}