import { prisma } from '@/lib/prisma'
import type { SessionUser } from '@/modules/users/types'
import {
  getAssignmentsForUser,
  getCertificatesForUser,
  getAllAssignments,
  getAllCourses,
} from '@/modules/courses/repository'
import { getAllUsers } from '@/modules/users/repository'
import { autoIssueCertificate } from '@/modules/learning/actions'
import { getDirectorateKey } from '@/lib/constants/directorates'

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
  const teamMembers = await prisma.user.findMany({
    where: { managerId: user.id, status: 'ACTIVE' },
    select: { id: true },
  })

  const teamSize = teamMembers.length
  const teamIds = teamMembers.map((m) => m.id)

  let teamAssignments = 0
  let teamCompleted = 0

  if (teamIds.length > 0) {
    teamAssignments = await prisma.courseAssignment.count({
      where: { userId: { in: teamIds } },
    })
    teamCompleted = await prisma.courseAssignment.count({
      where: { userId: { in: teamIds }, status: 'COMPLETED' },
    })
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
  const certCount = await prisma.certificate.count()
  const courses = await getAllCourses()
  const allAssignments = await getAllAssignments()

  const stats: StatCard[] = [
    { label: 'Certificates Issued', value: String(certCount), detail: 'Total verified completions' },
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

export type DepartmentStat = {
  department: string
  users: number
  completed: number
  total: number
  rate: number
  totalAttempts: number
  passedAttempts: number
  avgScore: number
  passRate: number
}

export type StaffComplianceRecord = {
  id: string
  userId: string
  name: string
  email: string
  department: string
  courseId: string
  courseCode: string
  courseTitle: string
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'EXPIRED'
  preTestScore: number | null
  postTestScore: number | null
  passed: boolean
  certificateNumber: string | null
  verificationToken?: string | null
  completedAt: string | null
  assignedAt: string
}

export type AnalyticsData = {
  totalUsers: number
  activeUsers: number
  totalCourses: number
  publishedCourses: number
  totalAssignments: number
  completedAssignments: number
  overallCompletionRate: number
  overallAvgScore: number
  totalAssessmentsTaken: number
  departmentStats: DepartmentStat[]
  courseStats: { code: string; title: string; assigned: number; completed: number; rate: number }[]
  staffRecords: StaffComplianceRecord[]
  recentActivity: { action: string; date: string; detail: string }[]
}

export async function getAnalyticsData(): Promise<AnalyticsData> {
  const allUsers = await getAllUsers()
  const courses = await getAllCourses()

  const [allAssignments, allAttempts, allCertificates] = await Promise.all([
    prisma.courseAssignment.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
            status: true,
          },
        },
        course: {
          select: {
            id: true,
            code: true,
            title: true,
          },
        },
      },
      orderBy: { assignedAt: 'desc' },
    }),
    prisma.assessmentAttempt.findMany({
      select: {
        id: true,
        userId: true,
        courseId: true,
        score: true,
        passed: true,
        submittedAt: true,
        assessment: {
          select: {
            stage: true,
            title: true,
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    }),
    prisma.certificate.findMany({
      select: {
        userId: true,
        courseId: true,
        certificateNumber: true,
        verificationToken: true,
        issuedAt: true,
      },
    }),
  ])

  // Auto-heal: Ensure any officer who passed the POST_TEST has their certificate issued and emailed
  for (const att of allAttempts) {
    if (att.assessment?.stage === 'POST_TEST' && att.passed) {
      const hasCert = allCertificates.some((c) => c.userId === att.userId && c.courseId === att.courseId)
      if (!hasCert) {
        autoIssueCertificate(att.userId, att.courseId).catch(() => null)
      }
    }
  }

  const activeUsers = allUsers.filter((u) => u.status === 'ACTIVE').length
  const publishedCourses = courses.filter((c) => c.status === 'PUBLISHED').length
  const completedAssignments = allAssignments.filter((a) => a.status === 'COMPLETED').length
  const overallRate = allAssignments.length > 0
    ? Math.round((completedAssignments / allAssignments.length) * 100)
    : 0

  const userDeptMap = new Map<string, string>()
  for (const u of allUsers) {
    userDeptMap.set(u.id, getDirectorateKey(u.department))
  }

  const deptMap = new Map<string, {
    users: number
    completed: number
    total: number
    totalScore: number
    attemptsCount: number
    passedCount: number
  }>()

  for (const user of allUsers.filter((u) => u.status === 'ACTIVE')) {
    const dept = getDirectorateKey(user.department)
    if (!deptMap.has(dept)) {
      deptMap.set(dept, {
        users: 0,
        completed: 0,
        total: 0,
        totalScore: 0,
        attemptsCount: 0,
        passedCount: 0,
      })
    }
    const entry = deptMap.get(dept)!
    entry.users++

    const userAssignments = allAssignments.filter((a) => a.userId === user.id)
    entry.total += userAssignments.length
    entry.completed += userAssignments.filter((a) => a.status === 'COMPLETED').length
  }

  // Aggregate assessment scores per directorate
  for (const att of allAttempts) {
    const dept = userDeptMap.get(att.userId) || 'Unassigned'
    if (!deptMap.has(dept)) {
      deptMap.set(dept, {
        users: 0,
        completed: 0,
        total: 0,
        totalScore: 0,
        attemptsCount: 0,
        passedCount: 0,
      })
    }
    const entry = deptMap.get(dept)!
    entry.attemptsCount++
    entry.totalScore += att.score
    if (att.passed) {
      entry.passedCount++
    }
  }

  const departmentStats: DepartmentStat[] = Array.from(deptMap.entries()).map(([department, data]) => ({
    department,
    users: data.users,
    completed: data.completed,
    total: data.total,
    rate: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
    totalAttempts: data.attemptsCount,
    passedAttempts: data.passedCount,
    avgScore: data.attemptsCount > 0 ? Math.round(data.totalScore / data.attemptsCount) : 0,
    passRate: data.attemptsCount > 0 ? Math.round((data.passedCount / data.attemptsCount) * 100) : 0,
  })).sort((a, b) => b.users - a.users || b.total - a.total || a.department.localeCompare(b.department))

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

  const totalScoreSum = allAttempts.reduce((sum, a) => sum + a.score, 0)
  const overallAvgScore = allAttempts.length > 0 ? Math.round(totalScoreSum / allAttempts.length) : 0

  // Index attempts by userId_courseId
  const attemptsMap = new Map<string, { preTest: number | null; postTest: number | null; passed: boolean }>()
  for (const att of allAttempts) {
    const key = `${att.userId}_${att.courseId}`
    if (!attemptsMap.has(key)) {
      attemptsMap.set(key, { preTest: null, postTest: null, passed: false })
    }
    const item = attemptsMap.get(key)!
    if (att.assessment?.stage === 'PRE_TEST') {
      if (item.preTest === null || att.score > item.preTest) {
        item.preTest = att.score
      }
    } else {
      if (item.postTest === null || att.score > item.postTest) {
        item.postTest = att.score
      }
      if (att.passed) {
        item.passed = true
      }
    }
  }

  // Index certificates by userId_courseId
  const certMap = new Map<string, { certificateNumber: string; verificationToken: string }>()
  for (const cert of allCertificates) {
    certMap.set(`${cert.userId}_${cert.courseId}`, {
      certificateNumber: cert.certificateNumber,
      verificationToken: cert.verificationToken,
    })
  }

  const staffRecords: StaffComplianceRecord[] = allAssignments.map((a) => {
    const key = `${a.userId}_${a.courseId}`
    const attInfo = attemptsMap.get(key)
    const certInfo = certMap.get(key) || null
    const certNumber = certInfo?.certificateNumber || null

    const fallbackName = a.user?.name && !a.user.name.includes('@')
      ? a.user.name
      : a.user?.email
      ? a.user.email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
      : 'Staff Officer'

    return {
      id: a.id,
      userId: a.userId,
      name: fallbackName,
      email: a.user?.email || 'Unknown',
      department: getDirectorateKey(a.user?.department),
      courseId: a.courseId,
      courseCode: a.course?.code || 'QMS',
      courseTitle: a.course?.title || 'Mandatory Training',
      status: a.status as any,
      preTestScore: attInfo?.preTest ?? null,
      postTestScore: attInfo?.postTest ?? null,
      passed: attInfo?.passed || a.status === 'COMPLETED',
      certificateNumber: certNumber,
      verificationToken: certInfo?.verificationToken || null,
      completedAt: a.completedAt ? a.completedAt.toISOString() : null,
      assignedAt: a.assignedAt ? a.assignedAt.toISOString() : new Date().toISOString(),
    }
  }).sort((a, b) => {
    const statusOrder: Record<string, number> = { COMPLETED: 1, IN_PROGRESS: 2, OVERDUE: 3, ASSIGNED: 4, EXPIRED: 5 }
    const orderA = statusOrder[a.status] || 99
    const orderB = statusOrder[b.status] || 99
    if (orderA !== orderB) return orderA - orderB
    return a.name.localeCompare(b.name)
  })

  return {
    totalUsers: allUsers.length,
    activeUsers,
    totalCourses: courses.length,
    publishedCourses,
    totalAssignments: allAssignments.length,
    completedAssignments,
    overallCompletionRate: overallRate,
    overallAvgScore,
    totalAssessmentsTaken: allAttempts.length,
    departmentStats,
    courseStats,
    staffRecords,
    recentActivity: [],
  }
}
