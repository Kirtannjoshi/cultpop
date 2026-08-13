import AlbumDetailView from '../../../../components/AlbumDetailView';

export default async function AlbumPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params;
  return <AlbumDetailView albumId={id} />;
}
