import ContentDetail from '@/components/content/ContentDetail'

export default async function BulletinDetailPage({ params }) {
  return <ContentDetail type="bulletin" id={(await params).id} />
}
