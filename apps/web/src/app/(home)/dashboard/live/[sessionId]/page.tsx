import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/modules/auth/authorization'
import { getTrainingSessionWithDetails } from '@/modules/live-training/repository'
import { LiveClassroomView } from '@/components/live-classroom-view'

type Props = {
  params: Promise<{ sessionId: string }>
  searchParams?: Promise<{ code?: string }>
}

export default async function LiveClassroomPage({ params, searchParams }: Props) {
  const { sessionId } = await params
  const resolvedSearchParams = searchParams ? await searchParams : undefined
  const user = await requireUser()

  const session = await getTrainingSessionWithDetails(sessionId, user.id, resolvedSearchParams?.code)

  if (!session) {
    notFound()
  }

  return (
    <main style={{ minHeight: '100vh', background: '#f8fafc', padding: '1rem 0' }}>
      <LiveClassroomView
        session={session}
        currentUserId={user.id}
        currentUserName={user.name}
        currentUserRole={user.role}
        currentUserDept={user.department || null}
      />
    </main>
  )
}
