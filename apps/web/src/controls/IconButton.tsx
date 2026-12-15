import type { ButtonHTMLAttributes } from 'react'
import { cn } from '#shadcn/cn.ts'
import { Button } from '#shadcn/ui/button.tsx'

export function IconButton({
  label,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn('icon-button', className)}
      title={label}
      aria-label={label}
      {...props}
    />
  )
}
