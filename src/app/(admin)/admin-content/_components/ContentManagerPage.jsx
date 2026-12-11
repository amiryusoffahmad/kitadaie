'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit3, FileText, Library, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PageContainer, PageHeader, LoadingText, EmptyState } from '@/components/admin'
import ContentFormDialog from './ContentFormDialog'

const settings = { bulletin: { label: 'Bulletin', description: 'Announcements and organisational updates', icon: FileText }, article: { label: 'Articles', description: 'Editorial pieces and long-form reading', icon: FileText }, library: { label: 'Resources', managementLabel: 'Library', description: 'Books, references and PDF resources', icon: Library } }

export default function ContentManagerPage({ type }) {
  const current = settings[type]
  const Icon = current.icon
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const client = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['admin-content', type], queryFn: async () => { const response = await fetch(`/api/content?type=${type}&includeDrafts=true`); if (!response.ok) throw new Error('Failed to fetch content'); return response.json() } })
  const items = data?.data || []

  async function remove(item) {
    if (!window.confirm(`Delete “${item.title}”?`)) return
    const response = await fetch(`/api/content/${item.id}`, { method: 'DELETE' })
    if (!response.ok) return toast.error('Failed to delete content')
    toast.success('Content deleted'); client.invalidateQueries({ queryKey: ['admin-content', type] })
  }

  function edit(item) { setEditing(item); setOpen(true) }
  function create() { setEditing(null); setOpen(true) }

  return <PageContainer><PageHeader title={`${current.managementLabel || current.label} Management`} description={current.description} action={<Button onClick={create}><Plus className="mr-2 size-4" />Create {current.label === 'Articles' ? 'article' : current.label.toLowerCase()}</Button>} />{isLoading ? <LoadingText /> : items.length === 0 ? <Card><CardContent><EmptyState icon={Icon} title={`No ${current.label.toLowerCase()} yet`} description="Create your first piece of content to make it available here." action={<Button onClick={create}><Plus className="mr-2 size-4" />Create one</Button>} /></CardContent></Card> : <div className="space-y-3">{items.map((item) => <Card key={item.id}><CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-start gap-3"><div className="rounded-xl bg-selected p-2.5 text-brand"><Icon className="size-5" /></div><div className="min-w-0"><h2 className="truncate font-semibold">{item.title}</h2><p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{item.excerpt || item.description || 'No summary'}</p><div className="mt-2 flex flex-wrap gap-2"><Badge variant={item.status === 'published' ? 'default' : 'secondary'}>{item.status}</Badge>{item.is_featured ? <Badge variant="outline">Featured</Badge> : null}{item.category_name ? <Badge variant="outline">{item.category_name}</Badge> : null}</div></div></div><div className="flex shrink-0 gap-2"><Button variant="outline" size="sm" onClick={() => edit(item)}><Edit3 className="mr-2 size-4" />Edit</Button><Button variant="ghost" size="icon" onClick={() => remove(item)} aria-label={`Delete ${item.title}`}><Trash2 className="size-4 text-destructive" /></Button></div></CardContent></Card>)}</div>}<ContentFormDialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) setEditing(null) }} type={type} item={editing} onSaved={() => client.invalidateQueries({ queryKey: ['admin-content', type] })} /></PageContainer>
}
