/**
 * BrandLogo — Tsige Gebeya | ጽጌ ገበያ
 *
 * Uses the full horizontal wordmark (/brand/tsige-gebeya-logo.png)
 * and optionally the square TG app icon (/brand/tsige-gebeya-icon.png).
 *
 * variant="badge"  → crisp white rounded badge for dark backgrounds (navbar, footer, hero)
 * variant="plain"  → transparent logo directly on light backgrounds (sidebar, auth forms)
 */

import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export const LOGO_PATH  = '/brand/tsige-gebeya-logo.png'
export const ICON_PATH  = '/brand/tsige-gebeya-icon.png'
export const BRAND_NAME = 'Tsige Gebeya'

type LogoSize    = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
type LogoVariant = 'badge' | 'plain'

const HEIGHT: Record<LogoSize, number> = {
  xs:    22,
  sm:    28,
  md:    34,
  lg:    44,
  xl:    58,
  '2xl': 72,
}

// Padding for the white badge wrapper, scaled to logo size
const BADGE_PAD: Record<LogoSize, string> = {
  xs:    'px-2 py-1',
  sm:    'px-2.5 py-1.5',
  md:    'px-3 py-1.5',
  lg:    'px-3.5 py-2',
  xl:    'px-4 py-2.5',
  '2xl': 'px-5 py-3',
}

interface BrandLogoProps {
  size?:      LogoSize
  variant?:   LogoVariant
  className?: string
  linked?:    boolean
  showText?:  boolean
  iconOnly?:  boolean
}

function LogoImg({ height, iconOnly = false }: { height: number; iconOnly?: boolean }) {
  return (
    <img
      src={iconOnly ? ICON_PATH : LOGO_PATH}
      alt={BRAND_NAME}
      height={height}
      style={{
        height,
        width: iconOnly ? height : 'auto',
        objectFit: 'contain',
        display: 'block',
      }}
      className="select-none"
      draggable={false}
    />
  )
}

function BrandLogoInner({ size = 'md', variant = 'plain', className, showText = false, iconOnly = false }: BrandLogoProps) {
  const h = HEIGHT[size]

  // On dark backgrounds: wrap in a clean white rounded badge
  if (variant === 'badge') {
    return (
      <div className={cn('inline-flex items-center gap-2.5', className)}>
        <div className={cn(
          'bg-white/95 rounded-xl shadow-sm shrink-0',
          iconOnly ? 'p-1' : BADGE_PAD[size],
        )}>
          <LogoImg height={h} iconOnly={iconOnly} />
        </div>
        {showText && iconOnly && (
          <span className="text-white font-extrabold tracking-tight whitespace-nowrap" style={{ fontSize: h * 0.48 }}>
            Tsige Gebeya
          </span>
        )}
      </div>
    )
  }

  // Plain: just the image (for white/light backgrounds)
  if (showText && iconOnly) {
    return (
      <div className={cn('inline-flex items-center gap-2.5', className)}>
        <LogoImg height={h} iconOnly />
        <span className="text-gray-900 font-extrabold tracking-tight whitespace-nowrap" style={{ fontSize: h * 0.48 }}>
          Tsige Gebeya
        </span>
      </div>
    )
  }

  return <LogoImg height={h} iconOnly={iconOnly} />
}

export function BrandLogo({ size = 'md', variant = 'plain', className, linked = true, showText = false, iconOnly = false }: BrandLogoProps) {
  if (linked) {
    return (
      <Link to="/" aria-label={`${BRAND_NAME} — Home`} className="inline-flex items-center">
        <BrandLogoInner size={size} variant={variant} className={className} showText={showText} iconOnly={iconOnly} />
      </Link>
    )
  }
  return <BrandLogoInner size={size} variant={variant} className={className} showText={showText} iconOnly={iconOnly} />
}

export function BrandLogoImg({ size = 'md', variant = 'plain', className, iconOnly = false }: BrandLogoProps) {
  return <BrandLogoInner size={size} variant={variant} className={className} iconOnly={iconOnly} />
}
