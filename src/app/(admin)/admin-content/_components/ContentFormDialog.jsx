'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'

async function uploadFile(file, type) {
  // Use the same-origin authenticated route so browser CORS/extensions cannot
  // intercept a direct request to the external upload service.
  const form = new FormData()
  form.append('file', file)
  form.append('type', type)
  const response = await fetch('/api/uploads', { method: 'POST', body: form })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || !result.upload?.path) {
    throw new Error(result.error || 'Unable to upload file')
  }
  return {
    file_id: result.upload.id,
    file_path: new URL(result.upload.path, window.location.origin).toString(),
  }
}

export default function ContentFormDialog({ open, onOpenChange, type, item, onSaved }) {
  const editing = Boolean(item)
  const [form, setForm] = useState({ title: '', category_id: '', excerpt: '', content: '', status: 'draft', is_featured: false })
  const [file, setFile] = useState(null)
  const [cover, setCover] = useState(null)
  const [saving, setSaving] = useState(false)
  const { data: categoryData } = useQuery({ queryKey: ['content-categories'], queryFn: async () => (await fetch('/api/resources/categories')).json() })

  useEffect(() => {
    if (item) setForm({ title: item.title || '', category_id: item.category_id ? String(item.category_id) : '', excerpt: item.excerpt || item.description || '', content: item.content || '', status: item.status || 'draft', is_featured: Boolean(item.is_featured) })
    else setForm({ title: '', category_id: '', excerpt: '', content: '', status: 'draft', is_featured: false })
    setFile(null); setCover(null)
  }, [item, open])

  const categories = (categoryData?.data || []).filter((category) => type === 'bulletin' ? category.slug === 'bulletin' : type === 'article' ? ['article', 'articles'].includes(category.slug) : !['bulletin', 'article', 'articles'].includes(category.slug))
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  async function submit(event) {
    event.preventDefault()
    if (!form.title.trim()) return toast.error('Title is required')
    if (type === 'library' && !editing && !file) return toast.error('A PDF file is required for a new book')
    setSaving(true)
    try {
      const uploadedFile = file ? await uploadFile(file, 'resource') : {}
      const uploadedCover = cover ? await uploadFile(cover, 'resource-cover') : {}
      const payload = { ...form, content_type: type, category_id: form.category_id || null, ...(uploadedFile.file_id ? uploadedFile : {}), ...(uploadedCover.file_path ? { cover_image_path: uploadedCover.file_path } : {}) }
      const response = await fetch(editing ? `/api/content/${item.id}` : '/api/content', { method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Failed to save content')
      toast.success(editing ? 'Content updated' : 'Content created')
      onSaved(); onOpenChange(false)
    } catch (error) { toast.error(error.message || 'Failed to save content') }
    finally { setSaving(false) }
  }

  return <Dialog open={open} onOpenChange={(value) => !saving && onOpenChange(value)}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{editing ? 'Edit' : 'Create'} {type === 'bulletin' ? 'Bulletin' : type === 'article' ? 'Article' : 'Resource'}</DialogTitle><DialogDescription>Manage the content, visibility and supporting files.</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2 sm:col-span-2"><Label htmlFor="content-title">Title *</Label><Input id="content-title" value={form.title} onChange={(event) => setField('title', event.target.value)} required /></div><div className="space-y-2 sm:col-span-2"><Label>Category</Label><Select value={form.category_id} onValueChange={(value) => setField('category_id', value)}><SelectTrigger><SelectValue placeholder="Choose a category" /></SelectTrigger><SelectContent>{categories.map((category) => <SelectItem key={category.id} value={String(category.id)}>{category.name}</SelectItem>)}</SelectContent></Select></div></div><div className="space-y-2"><Label htmlFor="content-excerpt">Summary</Label><Textarea id="content-excerpt" value={form.excerpt} onChange={(event) => setField('excerpt', event.target.value)} rows={3} placeholder="Short summary shown on cards" /></div>{type !== 'library' && <div className="space-y-2"><Label htmlFor="content-body">Rich text content</Label><Textarea id="content-body" value={form.content} onChange={(event) => setField('content', event.target.value)} rows={10} placeholder="Write the article or announcement content here..." /></div>}{type === 'library' && <div className="space-y-2"><Label htmlFor="content-file">PDF {editing ? '(replace optional)' : '*'}</Label><Input id="content-file" type="file" accept="application/pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} /></div>}<div className="space-y-2"><Label htmlFor="content-cover">Cover image (optional)</Label><Input id="content-cover" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setCover(event.target.files?.[0] || null)} /></div><div className="flex flex-wrap items-center gap-6 rounded-xl border p-4"><div className="flex items-center gap-3"><Checkbox id="content-featured" checked={form.is_featured} onCheckedChange={(value) => setField('is_featured', value === true)} /><Label htmlFor="content-featured">Featured</Label></div><div className="min-w-40 space-y-2"><Label>Status</Label><Select value={form.status} onValueChange={(value) => setField('status', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draft</SelectItem><SelectItem value="published">Published</SelectItem></SelectContent></Select></div></div><DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create content'}</Button></DialogFooter></form></DialogContent></Dialog>
}
