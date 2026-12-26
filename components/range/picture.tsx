import type {ComponentProps} from 'react'
import {sitePath} from './paths'

type PictureProps = Omit<ComponentProps<'img'>, 'src' | 'alt'> & {src: string; alt: string}

export function Picture({src, alt, loading = 'lazy', ...attributes}: PictureProps) {
  // Serve existing, locally optimized files identically on static and Next.js hosts.
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...attributes} src={sitePath(src)} alt={alt} loading={loading} decoding="async"/>
}
