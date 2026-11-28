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

      {/* Plain div (not a Radix component) — safe to flex-center */}
      <div className="fixed inset-0 z-[9999] flex items-start sm:items-center justify-center p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] overflow-y-auto pointer-events-none">
        <DialogPrimitive.Content
          className={cn(
            'pointer-events-auto bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[85dvh] overflow-y-auto p-6 my-auto sm:my-0',
            className
          )}
          // Override Radix's own fixed+translate positioning with inline styles (beats CSS specificity)
          style={{ position: 'relative', top: 'auto', left: 'auto', transform: 'none', margin: 0 }}
          {...props}
        >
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
