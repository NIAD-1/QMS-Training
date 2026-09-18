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

export function courseAssignmentTemplate(userName: string, courseTitle: string, courseUrl: string) {
  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">New Training Assigned</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>You have been assigned a new mandatory training course on the NAFDAC QMS Training portal:</p>
    <div style="background-color: #f8fafc; border-left: 4px solid ${NAFDAC_GOLD}; padding: 16px; margin: 24px 0; border-radius: 0 4px 4px 0;">
      <h3 style="margin: 0; color: #0f172a; font-size: 18px;">${courseTitle}</h3>
    </div>
    
    <div style="background-color: #e0f2fe; border: 1px solid #bae6fd; padding: 16px; border-radius: 6px; margin: 24px 0;">
      <h4 style="margin: 0 0 12px 0; color: #0369a1; font-size: 15px;">Login Instructions</h4>
      <p style="margin: 0 0 8px 0; font-size: 14px; color: #0f172a;"><strong>Portal URL:</strong> <a href="https://qlms.netlify.app" style="color: #0284c7; text-decoration: none;">qlms.netlify.app</a></p>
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
      <div style="background-color: #ecfdf5; color: #059669; display: inline-block; padding: 8px 16px; border-radius: 20px; font-weight: bold; font-size: 14px; border: 1px solid #a7f3d0;">
        Certificate Issued Successfully
      </div>
    </div>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>Congratulations on successfully completing the training course:</p>
    <p style="font-weight: 600; font-size: 18px; color: ${NAFDAC_BLUE}; text-align: center; margin: 24px 0;">${courseTitle}</p>
    <p>Your official Certificate of Completion has been generated and recorded in the central QMS registry.</p>
    <table style="width: 100%; border-collapse: collapse; margin: 24px 0; background-color: #f8fafc; border-radius: 6px; overflow: hidden; border: 1px solid #e2e8f0;">
      <tr>
        <td style="padding: 12px 16px; color: #64748b; font-size: 14px; border-bottom: 1px solid #e2e8f0;">Certificate ID</td>
        <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #0f172a; border-bottom: 1px solid #e2e8f0;">${certNumber}</td>
      </tr>
      <tr>
        <td style="padding: 12px 16px; color: #64748b; font-size: 14px;">Issue Date</td>
        <td style="padding: 12px 16px; font-weight: 600; color: #0f172a;">${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
      </tr>
    </table>
    <p>You can view, download, or print your official certificate at any time using the link below.</p>
  `
  return getBaseTemplate(`Certificate Issued: ${courseTitle}`, content, { text: 'View & Print Certificate', url: verifyUrl })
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
      <h3 style="margin: 0; color: #065f46; font-size: 18px;">📚 ${courseTitle}</h3>
      <p style="margin: 8px 0 0 0; color: #475569; font-size: 14px;">This training is required to maintain NAFDAC regulatory compliance and institutional quality standards.</p>
    </div>

    ${inviteCodeSnippet}

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <h4 style="margin: 0 0 16px 0; color: ${NAFDAC_BLUE}; font-size: 16px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px;">
        📋 How to Use the Platform & Complete Your Training
      </h4>
      
      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 4px 0; font-weight: 700; color: #0f172a; font-size: 14px;">
          Step 1: Access & Sign In to the Portal
        </p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
          Click the <strong>"Go to Training Portal & Start"</strong> button below or visit <a href="${loginUrl}" style="color: #0f5132; font-weight: 600;">${loginUrl}</a>.
          <br/>• <strong>Option A (First-Time Activation):</strong> Enter your official email and invite code <code>${inviteCode || 'NAFDAC-QMS-2026'}</code>, then create your personalized password.
          <br/>• <strong>Option B (Direct Sign-In):</strong> If your account is pre-provisioned, click "Password Sign-In" and log in using your email and the default password: <code>Nafdac@2024</code>.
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
          Step 5: Download Your Certificate 🎓
        </p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">
          Upon passing, your official NAFDAC Certificate of Completion is auto-generated with a unique verification number, recorded in the central compliance audit registry, and available under the <strong>Certificates</strong> tab.
        </p>
      </div>
    </div>

    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px 16px; border-radius: 6px; margin: 20px 0;">
      <p style="margin: 0; font-size: 13px; color: #166534;">
        💡 <strong>Quick Navigation Guide:</strong> Access <strong>My Training</strong> to resume active courses, <strong>Certificates</strong> to view all earned qualifications, and <strong>Help</strong> for technical assistance.
      </p>
    </div>

    <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
      Please complete this training within the specified timeline to maintain continuous institutional compliance.
    </p>
  `
  return getBaseTemplate(`NAFDAC Training Invitation: ${courseTitle}`, content, { text: 'Go to Training Portal & Start', url: loginUrl })
}
