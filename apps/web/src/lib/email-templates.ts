const NAFDAC_BLUE = '#0f2d59'
const NAFDAC_GOLD = '#d4af37'
const NAFDAC_GREEN = '#0f5132'

export function getBaseTemplate(title: string, content: string, callToAction?: { text: string, url: string }) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Segoe UI', Arial, sans-serif;
          background-color: #f8fafc;
          margin: 0;
          padding: 0;
          color: #1e293b;
          -webkit-font-smoothing: antialiased;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
          border: 1px solid #e2e8f0;
        }
        .header {
          background-color: ${NAFDAC_BLUE};
          color: #ffffff;
          padding: 24px 32px;
          text-align: center;
          border-bottom: 4px solid ${NAFDAC_GOLD};
        }
        .header h1 {
          margin: 0;
          font-size: 20px;
          font-weight: 600;
          letter-spacing: 0.5px;
        }
        .content {
          padding: 32px;
          font-size: 16px;
          line-height: 1.6;
        }
        .cta-container {
          text-align: center;
          margin-top: 32px;
        }
        .cta-button {
          display: inline-block;
          background-color: ${NAFDAC_GREEN};
          color: #ffffff;
          text-decoration: none;
          padding: 12px 24px;
          border-radius: 6px;
          font-weight: 600;
          font-size: 16px;
        }
        .footer {
          background-color: #f1f5f9;
          padding: 24px 32px;
          text-align: center;
          font-size: 13px;
          color: #64748b;
          border-top: 1px solid #e2e8f0;
        }
        .footer p {
          margin: 4px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>NAFDAC QMS Training Portal</h1>
        </div>
        <div class="content">
          ${content}
          
          ${callToAction ? `
            <div class="cta-container">
              <a href="${callToAction.url}" class="cta-button">${callToAction.text}</a>
            </div>
          ` : ''}
        </div>
        <div class="footer">
          <p>National Agency for Food and Drug Administration and Control</p>
          <p>Quality Management System Secretariat</p>
          <p style="margin-top: 12px; font-size: 11px;">This is an automated notification. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `
}

export function courseAssignmentTemplate(
  userName: string,
  courseTitle: string,
  courseUrl: string,
  portalUrl: string = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'
) {
  const portalDisplay = portalUrl.replace(/^https?:\/\//, '')
  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">New Training Assigned</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>You have been assigned a new mandatory training course on the NAFDAC QMS Training portal:</p>
    <div style="background-color: #f8fafc; border-left: 4px solid ${NAFDAC_GOLD}; padding: 16px; margin: 24px 0; border-radius: 0 4px 4px 0;">
      <h3 style="margin: 0; color: #0f172a; font-size: 18px;">${courseTitle}</h3>
    </div>
    
    <div style="background-color: #e0f2fe; border: 1px solid #bae6fd; padding: 16px; border-radius: 6px; margin: 24px 0;">
      <h4 style="margin: 0 0 12px 0; color: #0369a1; font-size: 15px;">Login Instructions</h4>
      <p style="margin: 0 0 8px 0; font-size: 14px; color: #0f172a;"><strong>Portal URL:</strong> <a href="${portalUrl}" style="color: #0284c7; text-decoration: none;">${portalDisplay}</a></p>
      <p style="margin: 0; font-size: 14px; color: #0f172a;"><strong>Default Password:</strong> <code>Nafdac@2024</code></p>
      <p style="margin: 8px 0 0 0; font-size: 12px; color: #64748b;">(If you have already changed your password, please use your personalized password instead).</p>
    </div>

    <p>Please log in to the portal to review the course materials and complete any required assessments to ensure continuous compliance with QMS standards.</p>
  `
  return getBaseTemplate(`New Training Assignment: ${courseTitle}`, content, { text: 'Log In & Go to Course', url: courseUrl })
}

export function certificateIssuedTemplate(userName: string, courseTitle: string, certNumber: string, verifyUrl: string) {
  const content = `
    <div style="text-align: center; margin-bottom: 24px;">
      <div style="background-color: #ecfdf5; color: #059669; display: inline-block; padding: 8px 20px; border-radius: 24px; font-weight: 800; font-size: 14px; border: 1px solid #a7f3d0; letter-spacing: 0.5px;">
        COURSE COMPLETED & CERTIFICATE ISSUED
      </div>
    </div>

    <p style="font-size: 16px; margin: 0 0 16px 0;">Dear <strong>${userName}</strong>,</p>

    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px 0; color: #334155;">
      You have successfully satisfied all course prerequisites, completed the required instructional modules, and passed the final Quality Management System assessment for:
    </p>

    <div style="background-color: #f0fdf4; border-left: 5px solid ${NAFDAC_GREEN}; padding: 18px 20px; margin: 24px 0; border-radius: 0 8px 8px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
      <p style="margin: 0 0 4px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #065f46;">Accredited Course</p>
      <h3 style="margin: 0; color: #0f5132; font-size: 19px; line-height: 1.4;">${courseTitle}</h3>
    </div>

    <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0;">
      Your official <strong>NAFDAC Certificate of Completion</strong> has been registered in the official QMS compliance registry:
    </p>

    <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background-color: #f8fafc; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
      <tr>
        <td style="padding: 12px 18px; color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0; width: 38%;">Certificate ID</td>
        <td style="padding: 12px 18px; font-family: monospace; font-weight: 700; color: #0f172a; font-size: 14px; border-bottom: 1px solid #e2e8f0;">${certNumber}</td>
      </tr>
      <tr>
        <td style="padding: 12px 18px; color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0;">Issue Date</td>
        <td style="padding: 12px 18px; font-weight: 600; color: #0f172a; font-size: 14px; border-bottom: 1px solid #e2e8f0;">${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
      </tr>
      <tr>
        <td style="padding: 12px 18px; color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0;">Status</td>
        <td style="padding: 12px 18px; font-weight: 700; color: #059669; font-size: 14px; border-bottom: 1px solid #e2e8f0;">Verified & Valid (Director-General Endorsed)</td>
      </tr>
      <tr>
        <td style="padding: 12px 18px; color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">Registry Authority</td>
        <td style="padding: 12px 18px; font-weight: 600; color: #0f172a; font-size: 14px;">Directorate of Quality Management Systems (QMS)</td>
      </tr>
    </table>

    <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 24px 0;">
      <p style="margin: 0 0 6px 0; font-weight: 700; color: #1d4ed8; font-size: 14px;">How to Access & Save Your Certificate (PDF):</p>
      <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.5;">
        Click the green <strong>"Download Certificate (PDF)"</strong> button below to open your verified credential. You can instantly download your high-resolution A4 landscape PDF or send it to your printer.
      </p>
    </div>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 24px 0 0 0;">
      Direct Certificate Link:<br/>
      <a href="${verifyUrl}" style="color: #0284c7; word-break: break-all; font-size: 12px;">${verifyUrl}</a>
    </p>
  `
  return getBaseTemplate(`Certificate Issued: ${courseTitle}`, content, { text: 'Download Certificate (PDF)', url: verifyUrl })
}

export function liveTrainingInviteTemplate(userName: string, sessionTitle: string, startsAt: Date, sessionUrl: string) {
  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">Live Training Invitation</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>You have been invited to attend a live QMS training session:</p>
    <div style="background-color: #f8fafc; border-left: 4px solid ${NAFDAC_BLUE}; padding: 16px; margin: 24px 0; border-radius: 0 4px 4px 0;">
      <h3 style="margin: 0; color: #0f172a; font-size: 18px;">${sessionTitle}</h3>
      <p style="margin: 8px 0 0 0; color: #475569; font-weight: 600;">
        ${startsAt.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
      </p>
    </div>
    <p>Please mark your calendar. You can access the meeting link and session materials via the portal.</p>
  `
  return getBaseTemplate(`Live Session Invite: ${sessionTitle}`, content, { text: 'View Session Details', url: sessionUrl })
}

export function bulkTrainingInviteTemplate(userName: string, courseTitle: string, loginUrl: string, inviteCode?: string) {
  const inviteCodeSnippet = inviteCode
    ? `
    <div style="background-color: #ecfdf5; border: 2px solid ${NAFDAC_GREEN}; padding: 16px; border-radius: 8px; margin: 20px 0; text-align: center;">
      <p style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; color: #065f46;">Official Training Activation Code</p>
      <div style="font-family: monospace; font-size: 22px; font-weight: 800; color: #0f5132; letter-spacing: 0.1em; background: #ffffff; display: inline-block; padding: 6px 18px; border-radius: 6px; border: 1px solid #a7f3d0; margin-bottom: 8px;">
        ${inviteCode}
      </div>
      <p style="margin: 0; font-size: 12px; color: #047857;">Click the button below to automatically load this code and activate your training course.</p>
    </div>
    `
    : ''

  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">Official Invitation to Mandatory QMS Training</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>You have been enrolled in the following mandatory Quality Management System (QMS) training course on the official NAFDAC Training Portal:</p>
    <div style="background-color: #f0fdf4; border-left: 4px solid ${NAFDAC_GREEN}; padding: 16px; margin: 20px 0; border-radius: 0 6px 6px 0;">
      <h3 style="margin: 0; color: #065f46; font-size: 18px;">${courseTitle}</h3>
      <p style="margin: 8px 0 0 0; color: #475569; font-size: 14px;">This training is required to maintain NAFDAC regulatory compliance and institutional quality standards.</p>
    </div>

    ${inviteCodeSnippet}

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <h4 style="margin: 0 0 16px 0; color: ${NAFDAC_BLUE}; font-size: 16px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px;">
        Platform Instructions and Training Completion
      </h4>
      
      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #0f172a; font-size: 14px;">
          Step 1: Activate Your Account with Your Invite Code
        </p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
          Click the <strong>"Go to Training Portal & Start"</strong> button below or visit <a href="${loginUrl}" style="color: #0f5132; font-weight: 600;">${loginUrl}</a>.
          <br/>On the <strong>First-Time Activation</strong> tab, enter your official NAFDAC email address and your Invite Code <code>${inviteCode || 'NAFDAC-QMS-2026'}</code>, then create your secure personal password to activate and start your course.
        </p>
      </div>

      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #0f172a; font-size: 14px;">
          Step 2: Complete the Pre-Test (Diagnostic)
        </p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
          When you open the course, take the brief diagnostic Pre-Test assessment. Submitting the pre-test immediately unlocks your course content.
        </p>
      </div>

      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #0f172a; font-size: 14px;">
          Step 3: Study the Training Module
        </p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
          Watch the instructional video lecture and review the official Standard Operating Procedure (SOP) presentation slides.
        </p>
      </div>

      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #0f172a; font-size: 14px;">
          Step 4: Pass the Final Post-Test
        </p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
          Complete the final mastery assessment. A pass score (typically 70%) is required to earn your compliance credential.
        </p>
      </div>

      <div>
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #059669; font-size: 14px;">
          Step 5: Download Your Certificate
        </p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
          Upon passing, your official NAFDAC Certificate of Completion is auto-generated with a unique verification number, recorded in the official compliance audit registry, and available under the <strong>Certificates</strong> tab.
        </p>
      </div>
    </div>

    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px 16px; border-radius: 6px; margin: 20px 0;">
      <p style="margin: 0; font-size: 13px; color: #166534;">
        <strong>Quick Navigation Guide:</strong> Access <strong>My Training</strong> to resume active courses, <strong>Certificates</strong> to view all earned qualifications, and <strong>Help</strong> for technical assistance.
      </p>
    </div>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
      Please complete this training within the specified timeline to maintain continuous institutional compliance.
    </p>
  `
  return getBaseTemplate(`NAFDAC Training Invitation: ${courseTitle}`, content, { text: 'Go to Training Portal & Start', url: loginUrl })
}

export function platformMigrationTemplate(userName: string, newPortalUrl: string) {
  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">Important Platform Update</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>We are writing to inform you that the <strong>NAFDAC QMS Academy</strong> training portal has been migrated to a new, faster, and more reliable hosting platform.</p>

    <div style="background-color: #ecfdf5; border-left: 4px solid #10b981; padding: 16px; margin: 24px 0; border-radius: 0 4px 4px 0;">
      <h4 style="margin: 0 0 8px 0; color: #059669; font-size: 15px;">Your Data is Secure</h4>
      <p style="margin: 0; font-size: 14px; color: #0f172a;">All your training records, certificates, assessment scores, course progress, and account information are <strong>fully intact</strong>. Nothing has been lost or changed.</p>
    </div>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 6px; margin: 24px 0;">
      <h4 style="margin: 0 0 12px 0; color: ${NAFDAC_BLUE}; font-size: 15px;">What You Need to Know</h4>
      <ul style="margin: 0; padding-left: 20px; color: #334155; font-size: 14px; line-height: 1.8;">
        <li><strong>New Portal URL:</strong> <a href="${newPortalUrl}" style="color: #0284c7; text-decoration: none; font-weight: 600;">${newPortalUrl.replace('https://', '')}</a></li>
        <li><strong>Your login credentials</strong> remain unchanged. Use your existing NAFDAC email and password</li>
        <li><strong>All assigned courses</strong> and progress are exactly where you left off</li>
        <li><strong>All certificates</strong> you have earned remain valid and verifiable</li>
        <li><strong>First-time staff:</strong> If you haven't activated your account yet, your existing <strong>Invite Code remains 100% valid</strong>. Simply switch to the <em>Invite Code Activation</em> tab on the new portal to get started.</li>
      </ul>
    </div>

    <p style="font-size: 14px; color: #334155;">No action is required on your part. Simply use the new link above to access the portal and continue your learning journey.</p>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
      If you experience any issues accessing the platform, please contact us at
      <a href="mailto:qms.office@nafdac.gov.ng" style="color: #0284c7; text-decoration: none;">qms.office@nafdac.gov.ng</a>.
    </p>
  `
  return getBaseTemplate('Important: NAFDAC QMS Academy Has Moved', content, { text: 'Access the New Portal', url: newPortalUrl })
}

export function passwordResetMagicLinkTemplate(userName: string, magicLinkUrl: string) {
  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">Password Reset & Register New Password</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>We received a request to reset your password for your <strong>NAFDAC QMS Academy</strong> account.</p>
    
    <div style="background-color: #fefce8; border-left: 4px solid #ca8a04; padding: 16px; margin: 20px 0; border-radius: 0 4px 4px 0;">
      <h4 style="margin: 0 0 6px 0; color: #854d0e; font-size: 15px;">Action Required: Register a New Password</h4>
      <p style="margin: 0; font-size: 14px; color: #713f12; line-height: 1.5;">To keep your institutional account secure, please log in via the link below and immediately register a new password for future logins.</p>
    </div>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; margin: 20px 0;">
      <h4 style="margin: 0 0 10px 0; color: ${NAFDAC_BLUE}; font-size: 14px;">How to complete your password update:</h4>
      <ol style="margin: 0; padding-left: 20px; color: #334155; font-size: 14px; line-height: 1.8;">
        <li>Click the green button below: <strong>"Log In & Register New Password"</strong>.</li>
        <li>You will be taken directly to your <strong>Profile & Security Settings</strong>.</li>
        <li>Enter and confirm your <strong>new password</strong> (at least 6 characters).</li>
        <li>Click <strong>"Update Password"</strong> to save your new credentials.</li>
      </ol>
    </div>

    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px 16px; border-radius: 6px; margin: 20px 0; font-size: 13px; color: #166534;">
      <strong>Security Notice:</strong> This secure single-use link will expire in <strong>15 minutes</strong>. If you did not request this password reset, please notify <a href="mailto:qms.office@nafdac.gov.ng" style="color: #0284c7; text-decoration: none;">qms.office@nafdac.gov.ng</a> immediately.
    </div>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
      Kind regards,<br/>
      <strong>NAFDAC QMS Administration Team</strong>
    </p>
  `
  return getBaseTemplate('Action Required: Reset & Register Your New Password', content, { text: 'Log In & Register New Password', url: magicLinkUrl })
}

export function existingUserPrivateTrainingInviteTemplate({
  userName,
  sessionTitle,
  courseTitle,
  startsAt,
  timezone = 'WAT',
  inviteCode,
  classroomUrl,
  trainerName,
}: {
  userName: string
  sessionTitle: string
  courseTitle: string
  startsAt: Date
  timezone?: string
  inviteCode: string
  classroomUrl: string
  trainerName?: string | null
}) {
  const dateStr = startsAt.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const timeStr = startsAt.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const content = `
    <div style="text-align: center; margin-bottom: 20px;">
      <span style="background-color: #fef2f2; color: #991b1b; display: inline-block; padding: 6px 16px; border-radius: 20px; font-weight: 800; font-size: 13px; border: 1px solid #fecaca; letter-spacing: 0.05em; text-transform: uppercase;">
        Private Training Invitation
      </span>
    </div>

    <p style="font-size: 16px; margin: 0 0 16px 0;">Dear <strong>${userName}</strong>,</p>

    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px 0; color: #334155;">
      You have been invited by the Directorate of Quality Management Systems to attend a live training session:
    </p>

    <div style="background-color: #f8fafc; border-left: 5px solid ${NAFDAC_BLUE}; padding: 18px 20px; margin: 20px 0; border-radius: 0 8px 8px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
      <p style="margin: 0 0 4px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #64748b;">${courseTitle}</p>
      <h3 style="margin: 0; color: #0f172a; font-size: 18px; line-height: 1.4;">${sessionTitle}</h3>
      <p style="margin: 8px 0 0 0; color: #475569; font-size: 14px;">
        Date and Time: <strong>${dateStr} at ${timeStr} (${timezone})</strong>
      </p>
      ${trainerName ? `<p style="margin: 4px 0 0 0; color: #64748b; font-size: 13px;">Lead Trainer: <strong>${trainerName}</strong></p>` : ''}
    </div>

    <div style="background-color: #eff6ff; border: 2px dashed #93c5fd; padding: 18px; border-radius: 8px; margin: 24px 0; text-align: center;">
      <p style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: #1e40af;">Your Private Session Passcode</p>
      <div style="font-family: monospace; font-size: 24px; font-weight: 800; color: #1e3a8a; letter-spacing: 0.12em; background: #ffffff; display: inline-block; padding: 8px 22px; border-radius: 6px; border: 1px solid #bfdbfe; margin-bottom: 8px;">
        ${inviteCode}
      </div>
      <p style="margin: 0; font-size: 13px; color: #1e40af;">Your account is already pre-approved. Use this passcode if prompted in the classroom.</p>
    </div>

    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <p style="margin: 0 0 6px 0; font-weight: 700; color: #166534; font-size: 14px;">Virtual Classroom Access:</p>
      <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.5;">
        This session takes place directly inside your web browser. No software installation is required. Simply log in with your official NAFDAC credentials and click below to enter.
      </p>
    </div>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 24px 0 0 0;">
      Kind regards,<br/>
      <strong>Directorate of Quality Management Systems</strong>
    </p>
  `
  return getBaseTemplate(`Private Live Training Invitation: ${sessionTitle}`, content, { text: 'Log In & Enter Virtual Classroom', url: classroomUrl })
}

export function newLearnerPrivateTrainingInviteTemplate({
  userName,
  userEmail,
  sessionTitle,
  courseTitle,
  startsAt,
  timezone = 'WAT',
  inviteCode,
  loginUrl,
  trainerName,
}: {
  userName: string
  userEmail: string
  sessionTitle: string
  courseTitle: string
  startsAt: Date
  timezone?: string
  inviteCode: string
  loginUrl: string
  trainerName?: string | null
}) {
  const dateStr = startsAt.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const timeStr = startsAt.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const content = `
    <div style="text-align: center; margin-bottom: 20px;">
      <span style="background-color: #ecfdf5; color: #065f46; display: inline-block; padding: 6px 16px; border-radius: 20px; font-weight: 800; font-size: 13px; border: 1px solid #a7f3d0; letter-spacing: 0.05em; text-transform: uppercase;">
        Official Invitation &amp; Account Activation
      </span>
    </div>

    <p style="font-size: 16px; margin: 0 0 16px 0;">Dear <strong>${userName}</strong>,</p>

    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px 0; color: #334155;">
      You have been officially invited to attend a live training session on the <strong>NAFDAC QMS Academy Portal</strong>:
    </p>

    <div style="background-color: #f8fafc; border-left: 5px solid ${NAFDAC_GOLD}; padding: 18px 20px; margin: 20px 0; border-radius: 0 8px 8px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
      <p style="margin: 0 0 4px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #64748b;">${courseTitle}</p>
      <h3 style="margin: 0; color: #0f172a; font-size: 18px; line-height: 1.4;">${sessionTitle}</h3>
      <p style="margin: 8px 0 0 0; color: #475569; font-size: 14px;">
        Date and Time: <strong>${dateStr} at ${timeStr} (${timezone})</strong>
      </p>
      ${trainerName ? `<p style="margin: 4px 0 0 0; color: #64748b; font-size: 13px;">Lead Trainer: <strong>${trainerName}</strong></p>` : ''}
    </div>

    <div style="background-color: #fef2f2; border: 2px dashed #fca5a5; padding: 18px; border-radius: 8px; margin: 24px 0; text-align: center;">
      <p style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: #991b1b;">Your Private Session Passcode</p>
      <div style="font-family: monospace; font-size: 24px; font-weight: 800; color: #991b1b; letter-spacing: 0.12em; background: #ffffff; display: inline-block; padding: 8px 22px; border-radius: 6px; border: 1px solid #fecaca; margin-bottom: 8px;">
        ${inviteCode}
      </div>
      <p style="margin: 0; font-size: 13px; color: #b91c1c;">Keep this passcode safe. You will enter it to unlock the private classroom.</p>
    </div>

    <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <h4 style="margin: 0 0 14px 0; color: ${NAFDAC_BLUE}; font-size: 15px; border-bottom: 1.5px solid #dbeafe; padding-bottom: 8px;">
        First-Time Login &amp; Activation Steps
      </h4>
      
      <div style="margin-bottom: 14px;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #1e3a8a; font-size: 14px;">
          Step 1: Set Up Your Account Password
        </p>
        <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.5;">
          Click the button below: <strong>&quot;Activate Account &amp; Join Session&quot;</strong>.
          <br/>Enter your official email <code>${userEmail}</code>, verify via magic link or set your personal password.
        </p>
      </div>

      <div style="margin-bottom: 14px;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #1e3a8a; font-size: 14px;">
          Step 2: Enter the Live Classroom
        </p>
        <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.5;">
          Once logged in, go to the <strong>Live Training</strong> tab on your dashboard and enter with your passcode <code>${inviteCode}</code>.
        </p>
      </div>

      <div>
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #1e3a8a; font-size: 14px;">
          Step 3: Browser Access
        </p>
        <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.5;">
          No app installations required. Compatible with Google Chrome, Microsoft Edge, Safari, or Firefox.
        </p>
      </div>
    </div>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 24px 0 0 0;">
      Kind regards,<br/>
      <strong>Directorate of Quality Management Systems</strong>
    </p>
  `
  return getBaseTemplate(`Welcome & Private Training Invitation: ${sessionTitle}`, content, { text: 'Activate Account & Join Session', url: loginUrl })
}

export function sessionStartedLiveInviteTemplate({
  userName,
  sessionTitle,
  courseTitle,
  classroomUrl,
  trainerName,
}: {
  userName: string
  sessionTitle: string
  courseTitle: string
  classroomUrl: string
  trainerName?: string | null
}) {
  const content = `
    <div style="background-color: #fef2f2; border: 2px solid #ef4444; border-radius: 8px; padding: 16px; margin-bottom: 20px; text-align: center;">
      <span style="display: inline-block; background-color: #dc2626; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;">
        Live Session In Progress
      </span>
      <h2 style="margin: 0; color: #991b1b; font-size: 20px; font-weight: 800;">
        The Instructor Has Started the Meeting
      </h2>
      <p style="margin: 6px 0 0 0; color: #7f1d1d; font-size: 13px;">
        Your live training session is active right now. Click below to enter the classroom.
      </p>
    </div>

    <p>Dear <strong>${userName}</strong>,</p>
    <p>The interactive virtual classroom for <strong>${sessionTitle}</strong> (Course: <em>${courseTitle}</em>) has just been started by the instructor <strong>${trainerName || 'QMS Lead Officer'}</strong>.</p>
    
    <div style="background-color: #f8fafc; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0; border-radius: 0 6px 6px 0;">
      <h3 style="margin: 0; color: #0f172a; font-size: 16px;">${sessionTitle}</h3>
      <p style="margin: 6px 0 0 0; color: #475569; font-size: 13px;">
        Classroom access: <strong>Web Browser</strong> (No application download required).
      </p>
    </div>

    <p style="font-size: 14px; color: #334155; line-height: 1.6;">
      Please click the button below to connect your camera/microphone and join the live discussion.
    </p>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 24px 0 0 0;">
      Directorate of Quality Management Systems (QMS)<br/>
      <strong>National Agency for Food and Drug Administration and Control (NAFDAC)</strong>
    </p>
  `
  return getBaseTemplate(`Live Session Commenced: ${sessionTitle}`, content, { text: 'Join Live Classroom', url: classroomUrl })
}

export function publicSessionStartedBroadcastTemplate({
  userName,
  sessionTitle,
  courseTitle,
  classroomUrl,
  trainerName,
}: {
  userName: string
  sessionTitle: string
  courseTitle: string
  classroomUrl: string
  trainerName?: string | null
}) {
  const content = `
    <div style="background-color: #ecfdf5; border: 2px solid ${NAFDAC_GREEN}; border-radius: 8px; padding: 16px; margin-bottom: 20px; text-align: center;">
      <span style="display: inline-block; background-color: #059669; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;">
        Live Training Session In Progress
      </span>
      <h2 style="margin: 0; color: #065f46; font-size: 20px; font-weight: 800;">
        Live Training Session in Progress
      </h2>
      <p style="margin: 6px 0 0 0; color: #047857; font-size: 13px;">
        All NAFDAC officers and staff are welcome to participate.
      </p>
    </div>

    <p>Dear <strong>${userName}</strong>,</p>
    <p>A live public training session has just started on the NAFDAC QMS Training Portal:</p>
    
    <div style="background-color: #f0fdf4; border-left: 4px solid ${NAFDAC_GREEN}; padding: 16px; margin: 20px 0; border-radius: 0 6px 6px 0;">
      <h3 style="margin: 0; color: #065f46; font-size: 17px;">${sessionTitle}</h3>
      <p style="margin: 6px 0 0 0; color: #475569; font-size: 13px;">
        Course: <strong>${courseTitle}</strong> | Facilitator: <strong>${trainerName || 'QMS Lead Officer'}</strong>
      </p>
    </div>

    <p style="font-size: 14px; color: #334155; line-height: 1.6;">
      This session is open to everyone. Click the button below to join the virtual room, participate in real-time Q&amp;A, and log your attendance.
    </p>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 24px 0 0 0;">
      Directorate of Quality Management Systems (QMS)<br/>
      <strong>National Agency for Food and Drug Administration and Control (NAFDAC)</strong>
    </p>
  `
  return getBaseTemplate(`Live Session In Progress: ${sessionTitle}`, content, { text: 'Join Live Training Session', url: classroomUrl })
}

export function publicSessionScheduledAnnouncementTemplate({
  userName,
  sessionTitle,
  courseTitle,
  startsAt,
  timezone,
  classroomUrl,
  trainerName,
}: {
  userName: string
  sessionTitle: string
  courseTitle: string
  startsAt: Date
  timezone: string
  classroomUrl: string
  trainerName?: string | null
}) {
  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">New Live Training Scheduled</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>A new live public training course has been scheduled on the NAFDAC QMS Academy:</p>
    <div style="background-color: #f0fdf4; border-left: 4px solid ${NAFDAC_GREEN}; padding: 16px; margin: 20px 0; border-radius: 0 6px 6px 0;">
      <h3 style="margin: 0; color: #065f46; font-size: 18px;">${sessionTitle}</h3>
      <p style="margin: 6px 0 0 0; color: #475569; font-size: 14px;">Course: <strong>${courseTitle}</strong></p>
      <p style="margin: 4px 0 0 0; color: #0f172a; font-weight: 700; font-size: 14px;">
        Date and Time: <strong>${startsAt.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} (${timezone})</strong>
      </p>
      ${trainerName ? `<p style="margin: 4px 0 0 0; color: #64748b; font-size: 13px;">Lead Trainer: <strong>${trainerName}</strong></p>` : ''}
    </div>
    <p>This is a public session open to all officers. You can view session details and prepare in advance via the training portal.</p>
  `
  return getBaseTemplate(`Scheduled: ${sessionTitle}`, content, { text: 'View Live Session Details', url: classroomUrl })
}

export function incompleteCourseCertificateNoticeTemplate({
  userName,
  courseTitle,
  courseUrl,
  missingDetails,
}: {
  userName: string
  courseTitle: string
  courseUrl: string
  missingDetails?: string
}) {
  const content = `
    <div style="text-align: center; margin-bottom: 24px;">
      <div style="background-color: #fffbeb; color: #b45309; display: inline-block; padding: 8px 20px; border-radius: 24px; font-weight: 800; font-size: 13px; border: 1px solid #fde68a; letter-spacing: 0.5px;">
        ACTION REQUIRED: TRAINING COMPLETION PENDING
      </div>
    </div>

    <p style="font-size: 16px; margin: 0 0 16px 0;">Dear <strong>${userName}</strong>,</p>

    <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px 0; color: #334155;">
      During an automated compliance audit by the NAFDAC Quality Management System (QMS) Secretariat, our verification system noted that your training in the following accredited course has uncompleted requirements:
    </p>

    <div style="background-color: #f8fafc; border-left: 5px solid ${NAFDAC_GOLD}; padding: 18px 20px; margin: 24px 0; border-radius: 0 8px 8px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
      <p style="margin: 0 0 4px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #854d0e;">Accredited Course</p>
      <h3 style="margin: 0; color: #0f172a; font-size: 18px; line-height: 1.4;">${courseTitle}</h3>
      ${missingDetails ? `<p style="margin: 8px 0 0 0; color: #b45309; font-size: 13px; font-weight: 600;">Pending: ${missingDetails}</p>` : ''}
    </div>

    <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 18px; margin: 24px 0;">
      <h4 style="margin: 0 0 8px 0; color: #1e40af; font-size: 15px;">Institutional Compliance Requirement:</h4>
      <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.6;">
        Under statutory NAFDAC Quality Management System regulations and ISO 9001:2015 audit standards, official certificates are valid only upon <strong>100% completion of all syllabus modules, lessons, and passing the final assessment</strong>.
      </p>
      <p style="margin: 10px 0 0 0; font-size: 14px; color: #334155; line-height: 1.6;">
        If you previously received a preliminary certificate notification, please note that your certificate has been placed on <strong>pending hold</strong> until all modules and assessments are finished.
      </p>
    </div>

    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 24px 0;">
      <p style="margin: 0 0 6px 0; font-weight: 700; color: #166534; font-size: 14px;">How to Access Your Official Certificate:</p>
      <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.5;">
        Please click the green <strong>"Resume & Complete Course"</strong> button below to return to your course, finish all remaining module lessons, and submit your final assessment. Once all requirements are fulfilled, your official Certificate of Completion will be immediately certified, active, and accessible in your portal.
      </p>
    </div>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 24px 0 0 0;">
      Directorate of Quality Management Systems (QMS)<br/>
      <strong>National Agency for Food and Drug Administration and Control (NAFDAC)</strong>
    </p>
  `
  return getBaseTemplate(
    `Action Required: Complete ${courseTitle} to Access Certificate`,
    content,
    { text: 'Resume & Complete Course', url: courseUrl }
  )
}




