'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Bookmark, Check, Download, ExternalLink, FileText, Share2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatDate, mediaUrl } from './ContentFeed'

export default function ContentDetail({ type, id }) {
  const [copied, setCopied] = useState(false)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['content-item', id],
    queryFn: async () => {
      const response = await fetch(`/api/content/${id}`)
      if (!response.ok) throw new Error('Content not found')
      return response.json()
    },
  })
  const item = data?.data
  const fileUrl = item?.file_path ? mediaUrl(item.file_path) : null
  const typeLabel = type === 'bulletin' ? 'Bulletin' : type === 'article' ? 'Article' : 'Resources'

  async function toggleBookmark() {
    if (!item) return
    const response = await fetch(`/api/content/bookmarks${item.bookmarked ? `?resource_id=${item.id}` : ''}`, { method: item.bookmarked ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json' }, body: item.bookmarked ? undefined : JSON.stringify({ resource_id: item.id }) })
    if (response.ok) window.location.reload()
  }

  async function share() {
    const url = window.location.href
    if (navigator.share) await navigator.share({ title: item.title, url })
    else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800) }
  }

  if (isLoading) return <div className="h-80 animate-pulse rounded-2xl bg-muted" />
  if (isError || !item) return <Card><CardContent className="py-12 text-center"><p className="font-medium">This content is no longer available.</p><Button asChild variant="link" className="mt-2"><Link href={`/${type}`}>Back to {typeLabel.toLowerCase()}</Link></Button></CardContent></Card>

  return <article className="space-y-5 pb-6">
    <div className="flex items-center justify-between gap-3"><Button asChild variant="ghost" size="sm"><Link href={`/${type}`}><ArrowLeft className="mr-2 size-4" />Back to {typeLabel.toLowerCase()}</Link></Button><div className="flex gap-2"><Button variant="outline" size="icon" onClick={toggleBookmark} aria-label={item.bookmarked ? 'Remove bookmark' : 'Bookmark'}><Bookmark className={item.bookmarked ? 'fill-current text-brand' : ''} /></Button><Button variant="outline" size="icon" onClick={share} aria-label="Share"><Share2 /></Button></div></div>
    {type !== 'library' && item.cover_image_path && <div className="overflow-hidden rounded-2xl bg-muted"><img src={mediaUrl(item.cover_image_path)} alt="" className="max-h-112 w-full object-cover" /></div>}
    <header className="space-y-4"><div className="flex flex-wrap items-center gap-2"><Badge>{item.category_name || typeLabel}</Badge><span className="text-sm text-muted-foreground">{formatDate(item.published_at || item.created_at)}</span></div><h1 className="text-3xl font-bold leading-tight tracking-tight">{item.title}</h1>{item.excerpt && <p className="text-base leading-7 text-muted-foreground">{item.excerpt}</p>}</header>
    {type === 'library' && fileUrl && <Card className="overflow-hidden"><CardContent className="space-y-3 p-3"><div className="h-[55vh] min-h-80 overflow-hidden rounded-xl border bg-muted"><object data={fileUrl} type="application/pdf" className="h-full w-full"><div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">PDF preview is unavailable in this browser.</div></object></div><div className="flex flex-wrap gap-2"><Button asChild><a href={fileUrl} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 size-4" />Open PDF</a></Button><Button asChild variant="outline"><a href={fileUrl} download><Download className="mr-2 size-4" />Download</a></Button></div></CardContent></Card>}
    {item.content && <div className="prose prose-slate max-w-none whitespace-pre-wrap text-[1.05rem] leading-8">{item.content}</div>}
    {type !== 'library' && !item.content && <Card><CardContent className="py-10 text-center text-muted-foreground"><FileText className="mx-auto mb-3 size-8" />More detail will be added soon.</CardContent></Card>}
    {copied && <div role="status" className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm text-background"><Check className="size-4" />Link copied</div>}
  </article>
}
