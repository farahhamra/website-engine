import { useState } from 'react'

export interface CategoryVisualProps {
  name: string
  image?: string
  index?: number
  className?: string
  width?: number
  height?: number
}

function isPlaceholderImage(src?: string): boolean {
  if (!src || !src.trim()) return true
  const lower = src.toLowerCase()
  return (
    lower.includes('placeholders/category-editorial') ||
    lower.includes('placeholders/product-studio') ||
    lower.endsWith('/headphones.svg') ||
    lower.endsWith('/chair.svg') ||
    lower.endsWith('/jacket.svg') ||
    lower.endsWith('/camera.svg') ||
    lower.endsWith('/watch.svg') ||
    lower.endsWith('/speaker.svg') ||
    lower.endsWith('/keyboard.svg') ||
    lower.endsWith('/earbuds.svg')
  )
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '•'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

/**
 * Renders a category image when a real photo is supplied, or a refined,
 * theme-harmonized editorial monogram surface when ERP categories have no image.
 */
export function CategoryVisual({
  name,
  image,
  index,
  className = '',
  width = 600,
  height = 520,
}: CategoryVisualProps) {
  const [failed, setFailed] = useState(false)
  const useEditorial = failed || isPlaceholderImage(image)

  if (useEditorial) {
    const num = index !== undefined ? String(index + 1).padStart(2, '0') : undefined
    return (
      <div
        className={`category-editorial-visual ${className}`.trim()}
        role="img"
        aria-label={name}
        data-category-placeholder="true"
      >
        <div className="category-editorial-grid" aria-hidden="true" />
        <div className="category-editorial-inner">
          {num && <span className="category-editorial-index">{num}</span>}
          <span className="category-editorial-monogram">{getInitials(name)}</span>
          <span className="category-editorial-label">{name}</span>
        </div>
      </div>
    )
  }

  return (
    <img
      src={image}
      alt={name}
      loading="lazy"
      width={width}
      height={height}
      className={className || undefined}
      onError={() => setFailed(true)}
    />
  )
}
