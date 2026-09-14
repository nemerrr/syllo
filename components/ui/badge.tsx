import { cn } from '@/lib/utils'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info'
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium',
      {
        'bg-zinc-800 text-zinc-400': variant === 'default',
        'bg-emerald-500/10 text-emerald-400': variant === 'success',
        'bg-amber-500/10 text-amber-400': variant === 'warning',
        'bg-red-500/10 text-red-400': variant === 'danger',
        'bg-indigo-500/10 text-indigo-400': variant === 'info',
      },
      className
    )} {...props} />
  )
}
