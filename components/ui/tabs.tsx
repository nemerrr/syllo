'use client'

import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'

export const Tabs = TabsPrimitive.Root

export function TabsList({ className, ...props }: TabsPrimitive.TabsListProps) {
  return (
    <TabsPrimitive.List
      className={cn('flex gap-1 bg-zinc-900 rounded-xl p-1 border border-zinc-800 overflow-x-auto scrollbar-hide', className)}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: TabsPrimitive.TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'flex-1 px-3 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-all text-zinc-500 hover:text-zinc-300 data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 whitespace-nowrap shrink-0 min-w-0',
        className
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: TabsPrimitive.TabsContentProps) {
  return (
    <TabsPrimitive.Content
      className={cn('mt-4 focus:outline-none', className)}
      {...props}
    />
  )
}
