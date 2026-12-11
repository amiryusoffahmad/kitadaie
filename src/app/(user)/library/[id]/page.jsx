import ContentDetail from '@/components/content/ContentDetail'

export default async function LibraryDetailPage({ params }) {
  return <ContentDetail type="library" id={(await params).id} />
}
