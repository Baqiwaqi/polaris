import type { ComponentProps } from 'react'
import { cn } from '#shared/lib/utils.ts'
import { fieldStyles } from '#shared/ui/input.tsx'

export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(fieldStyles, 'min-h-[43px] cursor-pointer', className)}
      {...props}
    />
  )
}
