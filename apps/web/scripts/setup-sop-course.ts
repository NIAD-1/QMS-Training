import * as dotenv from 'dotenv'
import { resolve } from 'path'
import * as fs from 'fs'
dotenv.config({ path: resolve(process.cwd(), '.env') })

// Now initialize admin App with storage options
import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp({
  credential: cert(serviceAccount),
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'shee-6b131.firebasestorage.app'
})

const adminAuth = getAuth(app)
const adminDb = getFirestore(app)
const bucket = getStorage(app).bucket()

const emails = [
  'agbon-ogieva.osaheni@nafdac.gov.ng',
  'afiniki.audu@nafdac.gov.ng',
  'wudelwe.damen@nafdac.gov.ng',
  'joyce.udeh@nafdac.gov.ng',
  'akinnubi.tinuola@nafdac.gov.ng',
  'Dahir.babanlungu@nafdac.gov.ng',
  'usman.ibrahim@nafdac.gov.ng',
  'jamila.muktar@nafdac.gov.ng',
  'falila.bello@nafdac.gov.ng',
  'chinelo.okafor@nafdac.gov.ng',
  'aisha.amusa@nafdac.gov.ng',
  'ibraheem.oluwaseun@nafdac.gov.ng',
  'tabitha.bukar@nafdac.gov.ng',
  'paul.faruna@nafdac.gov.ng',
  'Qms.office@nafdac.gov.ng',
  'Joseph.beatrice@nafdac.gov.ng',
  'laraba.tumba@nafdac.gov.ng',
  'nduka.ofoegbu@nafdac.gov.ng',
  'mshelia.rose@nafdac.gov.ng',
  'maria.aloko@nafdac.gov.ng',
  'anthonia.dunkwu@nafdac.gov.ng'
]

const TEMP_PASSWORD = 'TempPassword2026!'

async function run() {
  console.log('1. Creating Users...')
  const userIds: string[] = []
  
  for (const email of emails) {
    const cleanEmail = email.toLowerCase().trim()
    let uid = ''
    try {
      const userRecord = await adminAuth.getUserByEmail(cleanEmail)
      uid = userRecord.uid
      console.log(`  User ${cleanEmail} already exists (${uid})`)
    } catch {
      const userRecord = await adminAuth.createUser({
        email: cleanEmail,
        password: TEMP_PASSWORD,
        displayName: cleanEmail.split('@')[0].replace(/\./g, ' ')
      })
      uid = userRecord.uid
      console.log(`  Created user ${cleanEmail} (${uid})`)
    }
    
    userIds.push(uid)
    await adminAuth.setCustomUserClaims(uid, { role: 'LEARNER' })
    
    await adminDb.collection('users').doc(uid).set({
      email: cleanEmail,
      name: cleanEmail.split('@')[0].replace(/\./g, ' '),
      role: 'LEARNER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, { merge: true })
  }

  console.log('\n2. Copying PPTX to public directory...')
  const pptxPath = '/Users/work/Desktop/Nafdac-QMS/nafdac-qms-academy/apps/web/src/app/(player)/PRESENTATION ON SOP REGULATIONS STAKEHOLDERS ENGAGEMENT.pptx'
  
  let slideDeckUrl = ''
  if (fs.existsSync(pptxPath)) {
    const destPath = resolve(process.cwd(), 'public/presentation_sop.pptx')
    fs.copyFileSync(pptxPath, destPath)
    // The CourseReaderClient intercepts the path if it contains firebasestorage. 
    // Since this is a direct local file, let's wrap it for the office viewer manually or just provide the local absolute URL.
    // However, Office Web Viewer REQUIRES a public internet accessible URL. A local URL (localhost) will NOT work with Office Web Viewer.
    // So we will just provide the file as a direct download link, OR since we are just testing, we can use a placeholder.
    // Wait, the PPTUploadClient we built wraps firebasestorage URLs. For localhost, we can't use Office Viewer.
    // Let's still copy it, but since Office Viewer won't work on localhost, the user will just get a download prompt, which proves the file is attached!
    slideDeckUrl = 'http://localhost:3001/presentation_sop.pptx'
    console.log('  Copied successfully! URL:', slideDeckUrl)
  } else {
    console.warn(`  PPTX file not found at ${pptxPath}. Using empty URL.`)
  }

  console.log('\n3. Creating Course Structure...')
  const now = new Date().toISOString()
  const courseRef = await adminDb.collection('courses').add({
    code: 'SOP-100',
    title: 'SOP REGULATIONS STAKEHOLDERS ENGAGEMENT',
    description: 'Training and assessment on SOP Regulations for Stakeholders Engagement.',
    category: 'Regulatory',
    status: 'PUBLISHED',
    createdById: 'system',
    publishedAt: now,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  })
  
  const courseId = courseRef.id
  console.log(`  Created Course: ${courseId}`)

  // Create Module
  const moduleRef = await adminDb.collection('courses').doc(courseId).collection('modules').add({
    title: 'Stakeholders Engagement Training',
    sortOrder: 0,
    courseId,
    createdAt: now,
    updatedAt: now,
  })
  const moduleId = moduleRef.id
  console.log(`  Created Module: ${moduleId}`)

  // Create Lesson
  await adminDb.collection('courses').doc(courseId).collection('modules').doc(moduleId).collection('lessons').add({
    title: 'SOP Regulations Presentation',
    lessonType: 'SLIDE_DECK',
    slideDeckUrl,
    durationMinutes: 30,
    isRequired: true,
    sortOrder: 0,
    moduleId,
    createdAt: now,
    updatedAt: now,
  })
  console.log('  Created Slide Deck Lesson')

  const questions = [
    {
      id: 'q1',
      questionText: 'Stakeholders meetings on a concerned set of Regulations are held after 45 days public comment period.',
      questionType: 'MULTIPLE_CHOICE',
      options: ['True', 'False'],
      correctOptionIndex: 1, // False
      points: 20
    },
    {
      id: 'q2',
      questionText: 'The Director General is responsible for the overall adherence to the provisions of this SOP.',
      questionType: 'MULTIPLE_CHOICE',
      options: ['True', 'False'],
      correctOptionIndex: 0, // True
      points: 20
    },
    {
      id: 'q3',
      questionText: 'The Stakeholders Engagement is presided over by --------------',
      questionType: 'MULTIPLE_CHOICE',
      options: ['HEAD OF RAC', 'RELEVANT', 'DG'],
      correctOptionIndex: 2, // DG
      points: 20
    },
    {
      id: 'q4',
      questionText: 'RAC Secretariat is expected to send out notice of meeting by email at least -------------- days before the meeting.',
      questionType: 'MULTIPLE_CHOICE',
      options: ['10 DAYS', '5 DAYS', '2 DAYS'],
      correctOptionIndex: 0, // 10 DAYS
      points: 20
    },
    {
      id: 'q5',
      questionText: 'All attendees shall fill the online attendance register by completing link provided.',
      questionType: 'MULTIPLE_CHOICE',
      options: ['True', 'False'],
      correctOptionIndex: 0, // True
      points: 20
    }
  ]

  // Create Pre-Test
  await adminDb.collection('courses').doc(courseId).collection('assessments').add({
    courseId,
    moduleId: null,
    title: 'Pre-Test: SOP Regulations',
    instructions: 'Please complete this pre-test before beginning the presentation.',
    passScore: 0, // Pre-tests usually don't require a pass score to proceed
    maxAttempts: 1,
    stage: 'PRE_TEST',
    questions,
    createdAt: now,
    updatedAt: now,
  })
  console.log('  Created Pre-Test')

  // Create Post-Test
  await adminDb.collection('courses').doc(courseId).collection('assessments').add({
    courseId,
    moduleId: null,
    title: 'Post-Test: SOP Regulations',
    instructions: 'You must score 100% to pass this assessment and earn your certificate.',
    passScore: 100,
    maxAttempts: null,
    stage: 'POST_TEST',
    questions,
    createdAt: now,
    updatedAt: now,
  })
  console.log('  Created Post-Test')

  console.log('\n4. Assigning Course to Users...')
  for (const uid of userIds) {
    await adminDb.collection('course_assignments').add({
      courseId,
      userId: uid,
      assignedById: 'system',
      mandatory: true,
      dueAt: null,
      assignedAt: now,
      completedAt: null,
      status: 'NOT_STARTED',
      createdAt: now,
      updatedAt: now,
    })
  }
  console.log(`  Assigned to ${userIds.length} users.`)

  console.log('\n✅ Setup Complete!')
  process.exit(0)
}

run().catch(console.error)
