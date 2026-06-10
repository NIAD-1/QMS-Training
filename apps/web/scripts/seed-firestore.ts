/**
 * NAFDAC QMS Academy — Firestore Seed Script
 *
 * Seeds the Firestore database with realistic training data for demonstration.
 * Run: npx tsx scripts/seed-firestore.ts
 *
 * Prerequisites:
 * - FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY must be set in .env
 * - Firebase Auth users should be created first (or use the admin user management page)
 */

import { initializeApp, cert, type ServiceAccount } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { config } from 'dotenv'
import { resolve } from 'path'

config({ path: resolve(process.cwd(), '.env') })

const serviceAccount: ServiceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID!,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
  privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, '\n'),
}

const app = initializeApp({ credential: cert(serviceAccount) })
const auth = getAuth(app)
const db = getFirestore(app)

const now = new Date().toISOString()

// ── Users ────────────────────────────────────────────────────

const users = [
  {
    email: 'admin@nafdac.local',
    password: 'Admin2026!',
    name: 'Chika Okonkwo',
    role: 'ADMIN',
    title: 'Learning Platform Administrator',
    department: 'Training and Compliance',
  },
  {
    email: 'supervisor@nafdac.local',
    password: 'Super2026!',
    name: 'Bala Yusuf',
    role: 'SUPERVISOR',
    title: 'Quality Operations Lead',
    department: 'Quality Operations',
  },
  {
    email: 'learner@nafdac.local',
    password: 'Staff2026!',
    name: 'Ada Nnaji',
    role: 'LEARNER',
    title: 'Quality Systems Officer',
    department: 'Regulatory Operations',
  },
  {
    email: 'auditor@nafdac.local',
    password: 'Audit2026!',
    name: 'Dami Afolayan',
    role: 'AUDITOR',
    title: 'Internal Quality Auditor',
    department: 'Quality Assurance',
  },
  {
    email: 'emeka.obi@nafdac.local',
    password: 'Staff2026!',
    name: 'Emeka Obi',
    role: 'LEARNER',
    title: 'Regulatory Affairs Officer',
    department: 'Regulatory Operations',
  },
  {
    email: 'fatima.sani@nafdac.local',
    password: 'Staff2026!',
    name: 'Fatima Sani',
    role: 'LEARNER',
    title: 'Compliance Analyst',
    department: 'Quality Assurance',
  },
]

// ── Courses ──────────────────────────────────────────────────

const courses = [
  {
    code: 'QMS-101',
    title: 'Introduction to Quality Management Systems',
    description: 'Foundational training on quality management principles, regulatory frameworks, and NAFDAC\'s role in ensuring product quality and safety. This course covers ISO 9001 basics, GMP principles, and the regulatory landscape.',
    category: 'Quality Management',
    status: 'PUBLISHED',
    modules: [
      {
        title: 'Understanding Quality Management',
        description: 'Core concepts of quality management and their application in regulatory environments.',
        lessons: [
          { title: 'What is Quality Management?', lessonType: 'VIDEO', durationMinutes: 15, isRequired: true },
          { title: 'ISO 9001 Framework Overview', lessonType: 'VIDEO', durationMinutes: 22, isRequired: true },
          { title: 'Quality Policy and Objectives', lessonType: 'VIDEO', durationMinutes: 12, isRequired: true },
        ],
      },
      {
        title: 'Regulatory Compliance Foundations',
        description: 'Understanding NAFDAC regulatory requirements and compliance obligations.',
        lessons: [
          { title: 'NAFDAC Regulatory Framework', lessonType: 'VIDEO', durationMinutes: 18, isRequired: true },
          { title: 'Good Manufacturing Practice (GMP)', lessonType: 'VIDEO', durationMinutes: 25, isRequired: true },
          { title: 'Documentation Requirements', lessonType: 'DOCUMENT', durationMinutes: 10, isRequired: false },
        ],
      },
    ],
  },
  {
    code: 'QMS-201',
    title: 'Post-Marketing Surveillance Procedures',
    description: 'Comprehensive training on post-marketing surveillance activities including adverse event monitoring, signal detection, and regulatory reporting obligations.',
    category: 'Compliance',
    status: 'PUBLISHED',
    modules: [
      {
        title: 'PMS Fundamentals',
        description: 'Core principles and procedures for post-marketing surveillance activities.',
        lessons: [
          { title: 'Introduction to PMS', lessonType: 'VIDEO', durationMinutes: 20, isRequired: true },
          { title: 'Adverse Event Reporting', lessonType: 'VIDEO', durationMinutes: 28, isRequired: true },
          { title: 'Signal Detection Methods', lessonType: 'VIDEO', durationMinutes: 18, isRequired: true },
        ],
      },
      {
        title: 'Field Operations',
        description: 'Conducting effective field surveillance and inspection activities.',
        lessons: [
          { title: 'Field Inspection Protocols', lessonType: 'VIDEO', durationMinutes: 22, isRequired: true },
          { title: 'Sample Collection Procedures', lessonType: 'VIDEO', durationMinutes: 15, isRequired: true },
          { title: 'Report Writing Standards', lessonType: 'DOCUMENT', durationMinutes: 12, isRequired: true },
        ],
      },
    ],
  },
  {
    code: 'QMS-301',
    title: 'Laboratory Quality Assurance',
    description: 'Training on laboratory quality systems, testing methodologies, and result validation for regulatory compliance.',
    category: 'Laboratory',
    status: 'PUBLISHED',
    modules: [
      {
        title: 'Laboratory Quality Systems',
        description: 'Setting up and maintaining quality systems in laboratory environments.',
        lessons: [
          { title: 'Lab Quality Policy', lessonType: 'VIDEO', durationMinutes: 14, isRequired: true },
          { title: 'Equipment Calibration', lessonType: 'VIDEO', durationMinutes: 20, isRequired: true },
          { title: 'Method Validation', lessonType: 'VIDEO', durationMinutes: 25, isRequired: true },
        ],
      },
      {
        title: 'Interactive Smart Deck Demo',
        lessons: [
          {
            title: 'Welcome to Smart Decks',
            lessonType: 'SMART_DECK',
            durationMinutes: 5,
            isRequired: true,
            contentBody: JSON.stringify([
              { id: '1', type: 'content', title: 'Welcome to Smart Decks', text: 'This is the future of interactive training. Smooth animations, immersive layouts, and focus-enhancing audio.', bgImage: 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?auto=format&fit=crop&q=80' },
              { id: '2', type: 'content', title: 'No more boring slides', text: 'We have replaced static PowerPoint embeds with native, responsive React components that feel alive.', bgImage: 'https://images.unsplash.com/photo-1557682224-5b8590cd9ec5?auto=format&fit=crop&q=80' },
              { id: '3', type: 'question', question: 'Are you paying attention?', options: ['Yes, this is awesome!', 'No, I am asleep.'], correctAnswer: 0, bgImage: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&q=80' },
              { id: '4', type: 'content', title: 'Knowledge Verified', text: 'Because you answered correctly, you are allowed to proceed. This ensures compliance and true engagement.', bgImage: 'https://images.unsplash.com/photo-1557683304-673a23048d34?auto=format&fit=crop&q=80' }
            ])
          }
        ],
      },
    ],
  },
  {
    code: 'QMS-102',
    title: 'Document Control and Records Management',
    description: 'Best practices for managing controlled documents, version control, and regulatory record keeping.',
    category: 'Quality Management',
    status: 'DRAFT',
    modules: [
      {
        title: 'Document Control Principles',
        lessons: [
          { title: 'Document Lifecycle Management', lessonType: 'VIDEO', durationMinutes: 16, isRequired: true },
          { title: 'Version Control Best Practices', lessonType: 'VIDEO', durationMinutes: 12, isRequired: true },
        ],
      },
    ],
  },
]

// ── Seed Execution ───────────────────────────────────────────

async function seed() {
  console.log('Starting Firestore seed...')

  // Create auth users and Firestore user documents
  const userIds: Record<string, string> = {}

  for (const userData of users) {
    try {
      // Check if user already exists
      let authUser
      try {
        authUser = await auth.getUserByEmail(userData.email)
        console.log(`  User ${userData.email} already exists (${authUser.uid})`)
      } catch {
        authUser = await auth.createUser({
          email: userData.email,
          displayName: userData.name,
          password: userData.password,
        })
        console.log(`  Created auth user: ${userData.email} (${authUser.uid})`)
      }

      await auth.setCustomUserClaims(authUser.uid, { role: userData.role })

      await db.collection('users').doc(authUser.uid).set({
        name: userData.name,
        email: userData.email,
        role: userData.role,
        title: userData.title,
        department: userData.department,
        status: 'ACTIVE',
        managerId: null,
        employeeId: null,
        createdAt: now,
        updatedAt: now,
      })

      userIds[userData.email] = authUser.uid
    } catch (err) {
      console.error(`  Failed to create user ${userData.email}:`, err)
    }
  }

  // Set manager relationships
  const supervisorId = userIds['supervisor@nafdac.local']
  if (supervisorId) {
    for (const email of ['learner@nafdac.local', 'emeka.obi@nafdac.local', 'fatima.sani@nafdac.local']) {
      const uid = userIds[email]
      if (uid) {
        await db.collection('users').doc(uid).update({ managerId: supervisorId })
      }
    }
  }

  console.log('\nSeeding courses...')

  const adminId = userIds['admin@nafdac.local'] || 'system'
  const learnerId = userIds['learner@nafdac.local']

  for (const courseData of courses) {
    const courseRef = await db.collection('courses').add({
      code: courseData.code,
      title: courseData.title,
      description: courseData.description,
      category: courseData.category,
      status: courseData.status,
      createdById: adminId,
      publishedAt: courseData.status === 'PUBLISHED' ? now : null,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    })

    console.log(`  Created course: ${courseData.code} (${courseRef.id})`)

    for (let mi = 0; mi < courseData.modules.length; mi++) {
      const mod = courseData.modules[mi]
      const moduleRef = await db
        .collection('courses')
        .doc(courseRef.id)
        .collection('modules')
        .add({
          title: mod.title,
          description: ('description' in mod ? mod.description : null) || null,
          sortOrder: mi,
          courseId: courseRef.id,
          createdAt: now,
          updatedAt: now,
        })

      for (let li = 0; li < mod.lessons.length; li++) {
        const lesson = mod.lessons[li]
        await db
          .collection('courses')
          .doc(courseRef.id)
          .collection('modules')
          .doc(moduleRef.id)
          .collection('lessons')
          .add({
            title: lesson.title,
            lessonType: lesson.lessonType,
            description: null,
            summary: null,
            thumbnailUrl: null,
            streamVideoUrl: null,
            streamEmbedUrl: null,
            streamVideoId: null,
            durationMinutes: lesson.durationMinutes,
            sortOrder: li,
            isRequired: lesson.isRequired,
            moduleId: moduleRef.id,
            createdAt: now,
            updatedAt: now,
          })
      }
    }

    // Assign published courses to learner
    if (courseData.status === 'PUBLISHED' && learnerId) {
      await db.collection('assignments').add({
        courseId: courseRef.id,
        userId: learnerId,
        assignedById: adminId,
        mandatory: true,
        dueAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        assignedAt: now,
        completedAt: null,
        status: 'ASSIGNED',
        createdAt: now,
        updatedAt: now,
      })
    }
  }

  console.log('\n✅ Seed complete!')
  console.log('\nDemo credentials:')
  console.log('  Admin:      admin@nafdac.local / Admin2026!')
  console.log('  Supervisor: supervisor@nafdac.local / Super2026!')
  console.log('  Staff:      learner@nafdac.local / Staff2026!')
  console.log('  Auditor:    auditor@nafdac.local / Audit2026!')

  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
