import type { ComponentProps } from 'react'
import { cn } from '#shared/lib/utils.ts'
import { fieldStyles } from '#shared/ui/input.tsx'

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldStyles, 'min-h-[70px] resize-y', className)}
      {...props}
    />
  )
}
