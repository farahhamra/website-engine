import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'
import { Package } from 'lucide-react'
import { useText } from '../core/i18n/useText'

export function MediaImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const t = useText()
  const ref = useRef<HTMLImageElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
    if (ref.current?.complete && !ref.current.naturalWidth) setFailed(true)
  }, [props.src])

  if (failed || !props.src) {
    return props.alt === '' ? null : (
      <div
        className="media-fallback media-studio-placeholder"
        role="img"
        aria-label={props.alt ?? t('Product preview')}
        style={{
          aspectRatio: `${Number(props.width) || 4}/${Number(props.height) || 3}`,
          maxWidth: props.width,
        }}
      >
        <div className="media-studio-badge" aria-hidden="true">
          <Package size={24} strokeWidth={1.5} />
        </div>
        <span className="media-studio-caption">{props.alt || t('No image available')}</span>
      </div>
    )
  }

  return (
    <img
      {...props}
      ref={ref}
      onError={(event) => {
        setFailed(true)
        props.onError?.(event)
      }}
    />
  )
}
