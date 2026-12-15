import type { ComponentProps } from 'react'
import { cn } from '#shadcn/cn.ts'
import { fieldStyles } from '#shadcn/ui/input.tsx'

export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(fieldStyles, 'min-h-[43px] cursor-pointer', className)}
      {...props}
    />
  )
}
