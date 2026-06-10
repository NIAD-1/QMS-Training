import * as dotenv from 'dotenv'
import { resolve } from 'path'
dotenv.config({ path: resolve(process.cwd(), '.env') })

import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp({
  credential: cert(serviceAccount)
})

const adminAuth = getAuth(app)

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

const NEW_PASSWORD = 'QMSTraining!'

async function updatePasswords() {
  console.log(`Updating passwords to: ${NEW_PASSWORD}`)
  
  for (const email of emails) {
    const cleanEmail = email.toLowerCase().trim()
    try {
      const user = await adminAuth.getUserByEmail(cleanEmail)
      await adminAuth.updateUser(user.uid, { password: NEW_PASSWORD })
      console.log(`✅ Updated password for ${cleanEmail}`)
    } catch (e: any) {
      console.log(`❌ Failed for ${cleanEmail}:`, e.message)
    }
  }

  console.log('All passwords updated successfully!')
  process.exit(0)
}

updatePasswords().catch(console.error)
