import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark' | 'link'
type Size    = 'sm' | 'md' | 'lg' | 'xl' | 'icon'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?:    Size
  loading?: boolean
}

const variantClasses: Record<Variant, string> = {
  primary:   'bg-accent-500 text-white hover:bg-accent-600 active:bg-accent-700 focus-visible:ring-accent-400 shadow-sm hover:shadow-md',
  secondary: 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 focus-visible:ring-accent-400 shadow-sm',
  ghost:     'text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus-visible:ring-gray-300',
  danger:    'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-400 shadow-sm',
  dark:      'bg-brand-700 text-white hover:bg-brand-800 focus-visible:ring-brand-500 shadow-sm hover:shadow-md',
  link:      'text-accent-600 hover:text-accent-700 hover:underline p-0 h-auto',
}

const sizeClasses: Record<Size, string> = {
  sm:   'h-8   px-3   text-xs  rounded-lg  gap-1.5',
  md:   'h-9   px-4   text-sm  rounded-xl  gap-2',
  lg:   'h-10  px-5   text-sm  rounded-xl  gap-2',
  xl:   'h-12  px-6   text-base rounded-xl gap-2',
  icon: 'h-9   w-9   text-sm  rounded-xl',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold',
        'transition-all duration-150 select-none whitespace-nowrap',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:pointer-events-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin shrink-0" size={14} /> : children}
    </button>
  ),
)
Button.displayName = 'Button'
