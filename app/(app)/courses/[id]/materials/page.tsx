import { redirect } from 'next/navigation'

export default function MaterialsPage({ params }: { params: { id: string } }) {
  redirect(`/courses/${params.id}`)
}
