import type { ComponentProps } from 'react'
import { cn } from '#shared/lib/utils.ts'

export const fieldStyles = cn(
  'w-full min-w-0 rounded-md border border-input bg-background px-[12px] py-[10px] text-base leading-[1.5] font-[420] tracking-[-0.004em] shadow-control outline-none transition-[border-color,box-shadow]',
  'placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
)

export function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input type={type} data-slot="input" className={cn(fieldStyles, 'min-h-[43px]', className)} {...props} />
  )
}
