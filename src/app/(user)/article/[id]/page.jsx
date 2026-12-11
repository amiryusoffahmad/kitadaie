import ContentDetail from '@/components/content/ContentDetail'

export default async function ArticleDetailPage({ params }) {
  return <ContentDetail type="article" id={(await params).id} />
}
