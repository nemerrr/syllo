import { cn } from '@/lib/utils'
import { InputHTMLAttributes, forwardRef } from 'react'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    const isDateOrNumber = type === 'date' || type === 'number' || type === 'time' || type === 'datetime-local'
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-base lg:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-colors',
          isDateOrNumber && 'min-h-[44px] sm:min-h-0',
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'
