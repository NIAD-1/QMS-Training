import * as nodemailer from 'nodemailer'

const users = [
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

async function main() {
  console.log('Generating secure test email account...')
  // Ethereal creates a fake SMTP server that traps emails and lets you view them in a browser
  const testAccount = await nodemailer.createTestAccount()

  const transporter = nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false, 
    auth: {
      user: testAccount.user, 
      pass: testAccount.pass, 
    },
  })

  console.log('Sending assignment emails to all 21 stakeholders...')

  // Sending the first 3 as a test so we don't flood the console with 21 links
  // You can change this to loop over all `users` if you want.
  const sampleUsers = users.slice(0, 3) 

  for (const email of sampleUsers) {
    const cleanEmail = email.toLowerCase().trim()
    const nameParts = cleanEmail.split('@')[0].split('.')
    const fullName = nameParts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')

    const mailOptions = {
      from: '"NAFDAC QMS Academy" <no-reply@nafdac.gov.ng>',
      to: cleanEmail,
      subject: '[EXT] MANDATORY TRAINING ASSIGNMENT: SOP Regulations Stakeholders Engagement',
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f0f7ff; border-radius: 8px;">
          
          <div style="background-color: #0c4a6e; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; margin-bottom: 20px;">
             <h1 style="color: white; margin: 0; font-size: 24px;">NAFDAC QMS Academy</h1>
          </div>

          <h2 style="color: #0c4a6e;">Dear ${fullName},</h2>
          
          <p>In order to be compliant with the Mandatory Training Policy, you have been assigned the mandatory training <strong>"SOP REGULATIONS STAKEHOLDERS ENGAGEMENT"</strong>, which must be completed within 6 months of today's date.</p>
          
          <div style="background-color: #fff; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <p style="margin-top: 0; font-weight: bold; color: #0f172a;">Your Initial Login Credentials:</p>
            <p style="margin: 5px 0;"><strong>Platform:</strong> <a href="http://localhost:3001/login" style="color: #2563eb; text-decoration: none;">QMS Academy Portal</a></p>
            <p style="margin: 5px 0;"><strong>Email ID:</strong> ${cleanEmail}</p>
            <p style="margin: 5px 0;"><strong>Temporary Password:</strong> TempPassword2026!</p>
            <p style="margin-bottom: 0; font-size: 0.9em; color: #ef4444;"><em>* You will be prompted to change this password upon first login.</em></p>
          </div>

          <p>Please log in, find the course under <strong>'My Training'</strong> or click on <strong>'Browse the Catalogue'</strong> where you will find your mandatory training under <strong>'ASSIGNED'</strong>. Launch the course to begin your pre-test.</p>
          
          <p>Please note that you do not have to complete the course in one go - you may study at your own pace, and for a duration, that suits your schedule. The presentation is accessible directly within the system.</p>

          <p>For guidance on the completion of your mandatory training and printing your certificate of completion, please consult the <strong>Help Center</strong> on the welcome page.</p>

          <br/>
          <p style="margin-bottom: 5px;">Kind regards,</p>
          <p style="font-weight: bold; margin-top: 0;">NAFDAC QMS Administration Team</p>
          
          <hr style="border: none; border-top: 1px solid #cbd5e1; margin: 30px 0 15px 0;" />
          <p style="font-size: 0.8em; color: #64748b; text-align: center;">Copyright ©2026 NAFDAC QMS Academy</p>
        </div>
      `
    }

    const info = await transporter.sendMail(mailOptions)
    console.log(`\nEmail sent to: ${cleanEmail}`)
    console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`)
  }

  console.log('\n✅ All sample emails sent! Click the Preview URLs above to view exactly what the email looks like.')
}

main().catch(console.error)
