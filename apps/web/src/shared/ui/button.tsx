import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '#shared/lib/utils.ts'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-[8px] whitespace-nowrap rounded-md text-base leading-normal font-semibold transition-colors disabled:pointer-events-none disabled:opacity-[0.42] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'border border-primary bg-primary text-primary-foreground shadow-primary-button hover:bg-primary-hover [&_svg]:stroke-[2.1]',
        destructive:
          'border border-destructive bg-destructive text-destructive-foreground shadow-control hover:bg-destructive-hover',
        outline: 'border border-input bg-background text-accent-foreground shadow-control hover:bg-accent',
        ghost: 'text-accent-foreground hover:bg-accent',
        link: 'text-primary hover:text-primary-hover underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-[39px] px-[15px]',
        icon: 'size-[32px] rounded-sm p-0 text-muted-foreground',
      },
    },
    compoundVariants: [{ variant: 'link', size: 'default', class: 'h-auto p-0 text-[13.5px] font-[590]' }],
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
