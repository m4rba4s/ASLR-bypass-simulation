import { type ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  glow?: boolean;
}

const paddingClasses = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export function Card({
  children,
  title,
  subtitle,
  className = '',
  padding = 'md',
  glow = false,
}: CardProps) {
  return (
    <div
      className={`
        bg-bg-card border border-border-color rounded-xl
        ${glow ? 'shadow-lg shadow-accent-primary/10' : ''}
        ${className}
      `}
    >
      {(title || subtitle) && (
        <div className="px-4 py-3 border-b border-border-color">
          {title && (
            <h3 className="text-text-primary font-mono font-semibold text-lg">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-text-secondary text-sm mt-1">{subtitle}</p>
          )}
        </div>
      )}
      <div className={paddingClasses[padding]}>{children}</div>
    </div>
  );
}

interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export function CardHeader({ children, className = '' }: CardHeaderProps) {
  return (
    <div className={`px-4 py-3 border-b border-border-color ${className}`}>
      {children}
    </div>
  );
}

interface CardContentProps {
  children: ReactNode;
  className?: string;
}

export function CardContent({ children, className = '' }: CardContentProps) {
  return <div className={`p-4 ${className}`}>{children}</div>;
}

interface CardFooterProps {
  children: ReactNode;
  className?: string;
}

export function CardFooter({ children, className = '' }: CardFooterProps) {
  return (
    <div
      className={`px-4 py-3 border-t border-border-color bg-bg-secondary/50 rounded-b-xl ${className}`}
    >
      {children}
    </div>
  );
}
