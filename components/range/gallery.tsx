'use client'

import {useEffect, useId, useRef, useState, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {ArrowLeft, ArrowRight, ExternalLink, Maximize2, X, ZoomIn, ZoomOut} from 'lucide-react'
import {useLocale} from './locale'
import {group, nextPhoto, photos, type Photo} from './photos'
import {Picture} from './picture'
import {sitePath} from './paths'

export function Preview({photo, children}: {photo: Photo; children?: ReactNode}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLAnchorElement>(null)
  const {lang} = useLocale()
  const image = photos[photo]
  return <>
    <a ref={trigger} href={sitePath(image.src)} target="_blank" rel="noopener noreferrer"
      aria-haspopup="dialog" className={children ? 'preview-link' : 'project-picture'} data-photo={photo}
      onClick={e => {
        // The image URL still works with no JS, in a new tab, or on an older browser.
        if (e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
            typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return
        e.preventDefault()
        setOpen(true)
      }}>
      {children ?? <>
        <Picture src={image.src} alt={image[lang]} width={image.width} height={image.height}/>
        <span className="expand" aria-hidden="true"><Maximize2 size={16}/></span>
      </>}
    </a>
    {open && createPortal(<Viewer first={photo} close={() => {
      setOpen(false)
      trigger.current?.focus({preventScroll:true})
    }}/>, document.body)}
  </>
}

function Viewer({first, close}: {first: Photo; close: () => void}) {
  const {lang, t} = useLocale()
  const dialog = useRef<HTMLDialogElement>(null)
  const touch = useRef<{x: number; y: number} | null>(null)
  const title = useId()
  const [id, setId] = useState(first)
  const [zoomed, setZoomed] = useState(false)
  const image = photos[id]
  const album = group(id)
  const multi = album.length > 1
  const move = (step: -1 | 1) => {
    setZoomed(false)
    setId(old => nextPhoto(old, step))
  }
  useEffect(() => {
    const box = dialog.current!
    box.showModal()
    return () => box.close()
  }, [])
  return <dialog className="viewer" ref={dialog} aria-labelledby={title}
    onClose={e => { if (!e.currentTarget.open) close() }}
    onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}
    onKeyDown={e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !multi || zoomed) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        move(e.key === 'ArrowRight' ? 1 : -1)
      }
    }}>
    <div className="viewer-frame">
      <div className="viewer-bar">
        <h2 id={title}>{multi ? 'WeKnora Knowledge Suite' : 'Great Skills'}</h2>
        <button type="button" className="viewer-close" aria-label={t('关闭预览','Close preview')}
          onClick={() => dialog.current?.close()}><X aria-hidden="true" size={21}/></button>
      </div>
      <div className="viewer-stage" data-zoomed={zoomed} key={id}
        tabIndex={zoomed ? 0 : undefined} role="region" aria-label={image[lang]}
        onTouchStart={e => {
          const first = e.touches[0]
          touch.current = !zoomed && multi && e.touches.length === 1 ? {x:first.clientX, y:first.clientY} : null
        }}
        onTouchCancel={() => {touch.current = null}}
        onTouchEnd={e => {
          const start = touch.current
          touch.current = null
          if (!start || !e.changedTouches.length) return
          const dx = e.changedTouches[0].clientX - start.x
          const dy = e.changedTouches[0].clientY - start.y
          if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) move(dx < 0 ? 1 : -1)
        }}>
        <Picture src={image.src} width={image.width} height={image.height} alt={image[lang]} loading="eager"/>
      </div>
      <div className="viewer-controls">
        <p aria-live="polite" aria-atomic="true">
          {multi && <span className="viewer-index">{album.indexOf(id) + 1} / {album.length}</span>}
          {image[lang]}
        </p>
        <div className="viewer-actions">
          <a href={sitePath(image.src)} target="_blank" rel="noopener noreferrer"
            aria-label={t('打开原图','Open original image')} title={t('打开原图','Open original image')}>
            <ExternalLink size={18} aria-hidden="true"/>
          </a>
          <button type="button" className="viewer-zoom" aria-pressed={zoomed}
            aria-label={t('原始尺寸','Actual size')} title={zoomed ? t('适应窗口','Fit to window') : t('原始尺寸','Actual size')}
            onClick={() => setZoomed(value => !value)}>
            {zoomed ? <ZoomOut size={20} aria-hidden="true"/> : <ZoomIn size={20} aria-hidden="true"/>}
          </button>
          {multi && <>
            <button type="button" className="viewer-previous" aria-label={t('上一张','Previous image')}
              onClick={() => move(-1)}><ArrowLeft size={20} aria-hidden="true"/></button>
            <button type="button" className="viewer-next" aria-label={t('下一张','Next image')}
              onClick={() => move(1)}><ArrowRight size={20} aria-hidden="true"/></button>
          </>}
        </div>
      </div>
    </div>
  </dialog>
}
