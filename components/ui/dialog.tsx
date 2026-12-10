'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

export function DialogOverlay({ className, ...props }: DialogPrimitive.DialogOverlayProps) {
  return (
    <DialogPrimitive.Overlay
      className={cn('fixed inset-0 z-50 bg-black/80', className)}
      {...props}
    />
  )
}

export function DialogContent({ className, children, ...props }: DialogPrimitive.DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      {/* Backdrop — z-[9999] beats any stacking context from transformed nav/header */}
      <DialogPrimitive.Overlay className="fixed inset-0 z-[9999] bg-black/80" />

      {/* Mobile: bottom sheet. Desktop: centered dialog */}
      <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto pointer-events-none">
        <DialogPrimitive.Content
          className={cn(
            'pointer-events-auto bg-zinc-900 border border-zinc-800 shadow-2xl w-full max-w-lg max-h-[85dvh] overflow-y-auto p-6',
            'rounded-t-2xl sm:rounded-2xl',
            'sm:my-0',
            className
          )}
          // Override Radix's own fixed+translate positioning with inline styles (beats CSS specificity)
          style={{ position: 'relative', top: 'auto', left: 'auto', transform: 'none', margin: 0, paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
          {...props}
        >
          {/* Drag handle for mobile bottom sheet */}
          <div className="sm:hidden flex justify-center mb-3 -mt-1">
            <div className="w-10 h-1 rounded-full" style={{ background: 'var(--fg-faint)' }} />
          </div>
          {children}
          <DialogPrimitive.Close className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-300 transition-colors">
            <X size={18} />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mb-4', className)} {...props} />
}

export function DialogTitle({ className, ...props }: DialogPrimitive.DialogTitleProps) {
  return <DialogPrimitive.Title className={cn('text-lg font-semibold text-zinc-100', className)} {...props} />
}

export function DialogDescription({ className, ...props }: DialogPrimitive.DialogDescriptionProps) {
  return <DialogPrimitive.Description className={cn('text-sm text-zinc-400 mt-1', className)} {...props} />
}
