import { redirect } from 'next/navigation'

export default function CourseAIPage({ params }: { params: { id: string } }) {
  redirect(`/courses/${params.id}`)
}
