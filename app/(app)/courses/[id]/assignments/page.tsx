import { redirect } from 'next/navigation'

export default function AssignmentsPage({ params }: { params: { id: string } }) {
  redirect(`/courses/${params.id}`)
}
