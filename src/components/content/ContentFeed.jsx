'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, FileText, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const uploadUrl = process.env.NEXT_PUBLIC_UPLOAD_API_URL || 'http://localhost:4000'
const config = {
  bulletin: { label: 'Bulletin', title: 'Bulletin', description: 'Announcements and updates from the KitaDaie community.' },
  article: { label: 'Article', title: 'Article', description: 'Thoughtful writing for growth, service and everyday practice.' },
  library: { label: 'Resources', title: 'Library', description: 'Books and references to keep close on your journey.' },
}
const sectionConfig = [
  { type: 'bulletin', title: 'Bulletin', href: '/bulletin' },
  { type: 'article', title: 'Article', href: '/article' },
  { type: 'library', title: 'Resources', href: '/resources' },
]

function mediaUrl(path) { return path ? (path.startsWith('http') ? path : uploadUrl + path) : null }
function formatDate(value) { return value ? new Date(value).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '' }

function SearchBar({ value, onChange, onSubmit, label }) {
  return <form onSubmit={onSubmit} className="relative" role="search"><Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" /><Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={'Search ' + label.toLowerCase() + '...'} aria-label={'Search ' + label} className="h-11 rounded-xl border-slate-200 bg-white pl-11 pr-4 shadow-sm" /></form>
}

function PageHeader({ page, isLanding }) {
  if (isLanding) return <header className="pb-1 pt-5"><div className="mx-auto flex max-w-3xl flex-col gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-950">{page.title}</h1><p className="text-base text-slate-600">{page.description}</p></div></header>
  return <header className="-mx-4 bg-brand px-4 pb-7 pt-4 text-white sm:-mx-6 sm:px-6"><div className="mx-auto flex max-w-3xl items-center justify-between"><Link href="/library" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label="Back to Library"><ArrowLeft className="size-5" aria-hidden="true" /></Link><span className="text-base font-semibold tracking-wide">{page.title}</span><span className="min-w-11" aria-hidden="true" /></div><div className="mx-auto mt-7 max-w-3xl"><h1 className="text-2xl font-bold tracking-tight">{page.title}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100">{page.description}</p></div></header>
}

function Cover({ item, type }) {
  if (type === 'library') return <div className="flex h-full w-full items-center justify-center bg-[#e7e8f3] px-4 text-center text-[#30345f]"><span className="line-clamp-6 text-sm font-semibold leading-5">{item.title}</span></div>
  const image = mediaUrl(item.cover_image_path)
  if (image) return <img src={image} alt="" className="h-full w-full object-cover" />
  return <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#e7e8f3] text-[#30345f]" aria-hidden="true"><FileText className="size-8" /><span className="text-[10px] font-semibold uppercase tracking-[0.14em]">{type === 'library' ? 'Preview' : 'Content'}</span></div>
}

function BulletinCard({ item }) {
  return <Link href={'/bulletin/' + item.id} className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#30345f]"><Card className="overflow-hidden border-slate-200 bg-white transition-shadow group-hover:shadow-md"><CardContent className="flex gap-4 p-3 sm:gap-5 sm:p-4"><div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-40"><Cover item={item} type="bulletin" /></div><div className="min-w-0 py-1"><div className="flex flex-wrap items-center gap-2 text-xs text-slate-500"><span>{item.category_name || 'Bulletin'}</span><span aria-hidden="true">·</span><span>{formatDate(item.published_at || item.created_at)}</span></div><h3 className="mt-2 line-clamp-2 text-lg font-bold leading-tight text-slate-900 group-hover:text-[#30345f]">{item.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-600">{item.excerpt || item.description || 'Read the latest update from KitaDaie.'}</p></div></CardContent></Card></Link>
}

function ArticleCard({ item }) {
  return <Link href={'/article/' + item.id} className="group block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#30345f]"><Card className="h-full overflow-hidden border-0 bg-[#f3f3fa] shadow-none transition-transform group-hover:-translate-y-0.5"><CardContent className="relative flex min-h-52 flex-col p-5"><div className="flex items-center gap-2 text-sm text-slate-700"><span className="inline-flex size-6 items-center justify-center rounded-full bg-orange-500 text-[10px] font-bold text-white">{(item.category_name || 'A').slice(0, 1).toUpperCase()}</span><span>{item.category_name || 'Article'}</span></div>{item.cover_image_path && <div className="absolute right-4 top-5 h-20 w-20 overflow-hidden rounded-xl"><Cover item={item} type="article" /></div>}<h3 className="mt-4 max-w-[72%] line-clamp-3 text-xl font-bold leading-tight text-slate-950 group-hover:text-[#30345f]">{item.title}</h3><div className="mt-auto pt-5 text-sm text-slate-500">{formatDate(item.published_at || item.created_at)}</div></CardContent></Card></Link>
}

function LibraryCard({ item }) {
  return <Link href={'/library/' + item.id} className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#30345f]"><div className="space-y-3"><div className="aspect-[3/4] overflow-hidden rounded-lg bg-[#e7e8f3] shadow-[5px_5px_0_#c9cbe0] transition-transform group-hover:-translate-y-1"><Cover item={item} type="library" /></div><p className="mt-1 text-xs text-slate-500">{item.category_name || 'Resource'}</p></div></Link>
}

function ContentItem({ item, type }) { return type === 'bulletin' ? <BulletinCard item={item} /> : type === 'library' ? <LibraryCard item={item} /> : <ArticleCard item={item} /> }

function LatestSlider({ section, items }) {
  const sliderRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const slider = sliderRef.current
    if (!slider) return undefined
    const update = () => {
      const cards = Array.from(slider.children)
      if (!cards.length) return
      const nextIndex = cards.reduce((closest, card, index) => Math.abs(card.offsetLeft - slider.scrollLeft) < Math.abs(cards[closest].offsetLeft - slider.scrollLeft) ? index : closest, 0)
      setActiveIndex(nextIndex)
    }
    slider.addEventListener('scroll', update, { passive: true })
    return () => slider.removeEventListener('scroll', update)
  }, [items.length])

  function showItem(index) {
    const slider = sliderRef.current
    const card = slider?.children[index]
    if (!slider || !card) return
    setActiveIndex(index)
    slider.scrollTo({ left: card.offsetLeft, behavior: 'smooth' })
  }

  return <div><div ref={sliderRef} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pr-2 [&::-webkit-scrollbar]:hidden">{items.map((item) => <div key={item.id} className={'shrink-0 snap-start ' + (section.type === 'library' ? 'w-33.75' : section.type === 'article' ? 'w-65' : 'w-[min(390px,calc(100vw-3rem))]')}><ContentItem item={item} type={section.type} /></div>)}</div>{items.length > 1 && <div className="flex justify-center gap-2 pt-1" aria-label={section.title + ' carousel position'}>{items.map((item, index) => <button key={item.id} type="button" onClick={() => showItem(index)} className={'size-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#30345f] ' + (index === activeIndex ? 'bg-[#30345f]' : 'bg-slate-300 hover:bg-slate-400')} aria-label={'Show ' + section.title.toLowerCase() + ' ' + (index + 1)} aria-current={index === activeIndex ? 'true' : undefined} />)}</div>}</div>
}

function Section({ section, items, isLanding }) {
  const cardLayout = section.type === 'bulletin' ? 'space-y-3' : section.type === 'library' ? 'grid grid-cols-3 gap-x-4 gap-y-6' : 'grid gap-3 sm:grid-cols-3'
  return <section className="space-y-4" aria-labelledby={section.type + '-heading'}>{isLanding && <div className="flex items-center justify-between gap-4"><h2 id={section.type + '-heading'} className="text-xl font-bold text-slate-950">{section.title}</h2><Link href={section.href} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[#30345f] hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#30345f]">See More<ArrowRight className="size-4" aria-hidden="true" /></Link></div>}{items.length ? isLanding ? <LatestSlider section={section} items={items} /> : <div className={cardLayout}>{items.map((item) => <ContentItem key={item.id} item={item} type={section.type} />)}</div> : <Card className="border-dashed bg-white"><CardContent className="py-8 text-center text-sm text-slate-500">No published {section.title.toLowerCase()} yet.</CardContent></Card>}</section>
}

function CategoryFilter({ categories, value, onChange }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label="Filter resources by category" className="h-11 w-full rounded-xl border-slate-200 bg-white px-4 shadow-sm"><SelectValue placeholder="Filter by category" /></SelectTrigger><SelectContent><SelectItem value="all">All resources</SelectItem>{categories.map((item) => <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>)}</SelectContent></Select>
}

export default function ContentFeed({ type, landing }) {
  const isLanding = landing ?? type === 'library'
  const isResourceListing = type === 'library' && !isLanding
  const page = isResourceListing ? { ...config.library, title: 'Resources' } : config[type]
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const { data: categoryData } = useQuery({ queryKey: ['resource-categories'], queryFn: async () => { const response = await fetch('/api/resources/categories'); if (!response.ok) throw new Error('Failed to fetch resource categories'); return response.json() }, enabled: isResourceListing })
  const categories = (categoryData?.data || []).filter((item) => !['bulletin', 'article', 'articles'].includes(item.slug))
  const { data, isLoading, isError } = useQuery({ queryKey: ['content', isLanding ? 'all' : type, query, category], queryFn: async () => { const params = new URLSearchParams(); if (!isLanding) params.set('type', type); if (query) params.set('q', query); if (isResourceListing && category !== 'all') params.set('category', category); const response = await fetch('/api/content?' + params); if (!response.ok) throw new Error('Failed to fetch content'); return response.json() } })
  const items = data?.data || []
  const sections = useMemo(() => sectionConfig.map((section) => ({ ...section, items: items.filter((item) => item.content_type === section.type).slice(0, 3) })), [items])
  function submitSearch(event) { event.preventDefault(); setQuery(search.trim()) }
  return <div className="min-h-full bg-[#f8f8fc] pb-8 text-slate-900"><PageHeader page={page} isLanding={isLanding} /><main className="mx-auto max-w-3xl space-y-8 px-4 pt-6 sm:px-6"><SearchBar value={search} onChange={setSearch} onSubmit={submitSearch} label={isLanding ? 'content' : page.label} />{isResourceListing && <CategoryFilter categories={categories} value={category} onChange={setCategory} />}{query && <div className="flex items-center justify-between text-sm text-slate-500"><span>Results for “{query}”</span><Button variant="ghost" size="sm" onClick={() => { setSearch(''); setQuery('') }}>Clear</Button></div>}{isLoading ? <div className="space-y-8" aria-label="Loading content">{[1, 2, 3].map((item) => <div key={item} className="space-y-3"><div className="h-7 w-28 animate-pulse rounded bg-slate-200" /><div className="h-40 animate-pulse rounded-2xl bg-slate-200" /></div>)}</div> : isError ? <Card><CardContent className="py-12 text-center text-sm text-slate-600">We couldn’t load this content. Please try again.</CardContent></Card> : isLanding ? <div className="space-y-10">{sections.map((section) => <Section key={section.type} section={section} items={section.items} isLanding />)}</div> : <Section section={sectionConfig.find((section) => section.type === type)} items={items} />}</main></div>
}

export { mediaUrl, formatDate }
