import { adminDb } from '@/lib/firebase-admin'
import type { SessionUser } from '@/modules/users/types'
import {
  getAssignmentsForUser,
  getCertificatesForUser,
  getAllAssignments,
  getAllCourses,
} from '@/modules/courses/repository'
import { getAllUsers } from '@/modules/users/repository'

type StatCard = {
  label: string
  value: string
  detail: string
}

type InsightItem = {
  title: string
  body: string
}

export async function getDashboardData(user: SessionUser) {
  if (user.role === 'ADMIN') {
    return getAdminDashboard()
  }

  if (user.role === 'SUPERVISOR') {
    return getSupervisorDashboard(user)
  }

  if (user.role === 'AUDITOR') {
    return getAuditorDashboard()
  }

  return getLearnerDashboard(user)
}

async function getLearnerDashboard(user: SessionUser) {
  const assignments = await getAssignmentsForUser(user.id)
  const certificates = await getCertificatesForUser(user.id)

  const total = assignments.length
  const completed = assignments.filter((a) => a.status === 'COMPLETED').length
  const inProgress = assignments.filter((a) => a.status === 'IN_PROGRESS').length
  const overdue = assignments.filter((a) => a.status === 'OVERDUE').length
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0

  const stats: StatCard[] = [
    { label: 'Assigned Courses', value: String(total), detail: 'Total training assignments' },
    { label: 'Completed', value: String(completed), detail: `${completionRate}% completion rate` },
    { label: 'In Progress', value: String(inProgress), detail: 'Currently active courses' },
    { label: 'Certificates Earned', value: String(certificates.length), detail: 'Verified completions' },
  ]

  const insights: InsightItem[] = []

  if (overdue > 0) {
    insights.push({
      title: 'Overdue Training',
      body: `You have ${overdue} overdue training assignment${overdue > 1 ? 's' : ''} that require${overdue === 1 ? 's' : ''} immediate attention.`,
    })
  }

  if (inProgress > 0) {
    insights.push({
      title: 'Continue Learning',
      body: `You have ${inProgress} course${inProgress > 1 ? 's' : ''} in progress. Resume training to maintain your learning streak.`,
    })
  }

  if (completed > 0 && completed === total) {
    insights.push({
      title: 'All Training Complete',
      body: 'You have completed all assigned training courses. Well done.',
    })
  }

  if (insights.length === 0) {
    insights.push({
      title: 'Welcome',
      body: 'Access your assigned courses from the dashboard or browse the course catalog.',
    })
  }

  return { stats, insights }
}

async function getAdminDashboard() {
  const courses = await getAllCourses()
  const allUsers = await getAllUsers()
  const allAssignments = await getAllAssignments()

  const published = courses.filter((c) => c.status === 'PUBLISHED').length
  const totalAssignments = allAssignments.length
  const completed = allAssignments.filter((a) => a.status === 'COMPLETED').length
  const activeUsers = allUsers.filter((u) => u.status === 'ACTIVE').length
  const completionRate = totalAssignments > 0 ? Math.round((completed / totalAssignments) * 100) : 0

  const stats: StatCard[] = [
    { label: 'Published Courses', value: String(published), detail: `${courses.length} total courses` },
    { label: 'Active Staff', value: String(activeUsers), detail: 'Registered platform users' },
    { label: 'Total Assignments', value: String(totalAssignments), detail: `${completed} completed` },
    { label: 'Completion Rate', value: `${completionRate}%`, detail: 'Platform-wide average' },
  ]

  const overdue = allAssignments.filter((a) => a.status === 'OVERDUE').length
  const insights: InsightItem[] = [
    {
      title: 'Platform Overview',
      body: `${activeUsers} staff members across ${new Set(allUsers.map((u) => u.department)).size} departments are using the training platform.`,
    },
  ]

  if (overdue > 0) {
    insights.push({
      title: 'Overdue Assignments',
      body: `${overdue} training assignment${overdue > 1 ? 's are' : ' is'} currently overdue across the organization.`,
    })
  }

  return { stats, insights }
}

async function getSupervisorDashboard(user: SessionUser) {
  const teamSnapshot = await adminDb
    .collection('users')
    .where('managerId', '==', user.id)
    .where('status', '==', 'ACTIVE')
    .get()

  const teamSize = teamSnapshot.size
  const teamIds = teamSnapshot.docs.map((d) => d.id)

  let teamAssignments = 0
  let teamCompleted = 0

  if (teamIds.length > 0) {
    const assignmentSnapshot = await adminDb
      .collection('assignments')
      .where('userId', 'in', teamIds.slice(0, 10))
      .get()

    teamAssignments = assignmentSnapshot.size
    teamCompleted = assignmentSnapshot.docs.filter((d) => d.data().status === 'COMPLETED').length
  }

  const completionRate = teamAssignments > 0 ? Math.round((teamCompleted / teamAssignments) * 100) : 0

  const stats: StatCard[] = [
    { label: 'Team Members', value: String(teamSize), detail: 'Direct reports in your group' },
    { label: 'Team Assignments', value: String(teamAssignments), detail: `${teamCompleted} completed` },
    { label: 'Team Completion', value: `${completionRate}%`, detail: 'Average completion rate' },
    { label: 'Pending Review', value: String(teamAssignments - teamCompleted), detail: 'Awaiting completion' },
  ]

  const insights: InsightItem[] = [
    {
      title: 'Team Compliance',
      body: `Your team has a ${completionRate}% training completion rate across ${teamAssignments} active assignments.`,
    },
  ]

  return { stats, insights }
}

async function getAuditorDashboard() {
  const certSnapshot = await adminDb.collection('certificates').get()
  const courses = await getAllCourses()
  const allAssignments = await getAllAssignments()

  const stats: StatCard[] = [
    { label: 'Certificates Issued', value: String(certSnapshot.size), detail: 'Total verified completions' },
    { label: 'Active Courses', value: String(courses.filter((c) => c.status === 'PUBLISHED').length), detail: 'Published training courses' },
    { label: 'Total Assignments', value: String(allAssignments.length), detail: 'All training records' },
    { label: 'Completion Evidence', value: String(allAssignments.filter((a) => a.status === 'COMPLETED').length), detail: 'Verified completed assignments' },
  ]

  const insights: InsightItem[] = [
    {
      title: 'Audit Readiness',
      body: 'All training completion records, assessment results, and certificates are available for compliance review.',
    },
  ]

  return { stats, insights }
}

// ── Analytics (Admin) ────────────────────────────────────────

export type AnalyticsData = {
  totalUsers: number
  activeUsers: number
  totalCourses: number
  publishedCourses: number
  totalAssignments: number
  completedAssignments: number
  overallCompletionRate: number
  departmentStats: { department: string; users: number; completed: number; total: number; rate: number }[]
  courseStats: { code: string; title: string; assigned: number; completed: number; rate: number }[]
  recentActivity: { action: string; date: string; detail: string }[]
}

export async function getAnalyticsData(): Promise<AnalyticsData> {
  const allUsers = await getAllUsers()
  const courses = await getAllCourses()
  const allAssignments = await getAllAssignments()

  const activeUsers = allUsers.filter((u) => u.status === 'ACTIVE').length
  const publishedCourses = courses.filter((c) => c.status === 'PUBLISHED').length
  const completedAssignments = allAssignments.filter((a) => a.status === 'COMPLETED').length
  const overallRate = allAssignments.length > 0
    ? Math.round((completedAssignments / allAssignments.length) * 100)
    : 0

  // Department breakdown
  const deptMap = new Map<string, { users: number; completed: number; total: number }>()
  for (const user of allUsers.filter((u) => u.status === 'ACTIVE')) {
    const dept = user.department || 'Unassigned'
    if (!deptMap.has(dept)) deptMap.set(dept, { users: 0, completed: 0, total: 0 })
    const entry = deptMap.get(dept)!
    entry.users++

    const userAssignments = allAssignments.filter((a) => a.userId === user.id)
    entry.total += userAssignments.length
    entry.completed += userAssignments.filter((a) => a.status === 'COMPLETED').length
  }

  const departmentStats = Array.from(deptMap.entries()).map(([department, data]) => ({
    department,
    ...data,
    rate: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
  })).sort((a, b) => b.rate - a.rate)

  // Course breakdown
  const courseStats = courses
    .filter((c) => c.status === 'PUBLISHED')
    .map((course) => {
      const courseAssignments = allAssignments.filter((a) => a.courseId === course.id)
      const completed = courseAssignments.filter((a) => a.status === 'COMPLETED').length
      return {
        code: course.code,
        title: course.title,
        assigned: courseAssignments.length,
        completed,
        rate: courseAssignments.length > 0 ? Math.round((completed / courseAssignments.length) * 100) : 0,
      }
    })
    .sort((a, b) => b.assigned - a.assigned)

  return {
    totalUsers: allUsers.length,
    activeUsers,
    totalCourses: courses.length,
    publishedCourses,
    totalAssignments: allAssignments.length,
    completedAssignments,
    overallCompletionRate: overallRate,
    departmentStats,
    courseStats,
    recentActivity: [],
  }
}
