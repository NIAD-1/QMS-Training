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

export function bulkTrainingInviteTemplate(userName: string, courseTitle: string, loginUrl: string) {
  const content = `
    <h2 style="color: ${NAFDAC_BLUE}; margin-top: 0; font-size: 20px;">You Have Been Invited to Mandatory Training</h2>
    <p>Dear <strong>${userName}</strong>,</p>
    <p>You have been enrolled in the following mandatory QMS training course:</p>
    <div style="background-color: #f0fdf4; border-left: 4px solid ${NAFDAC_GREEN}; padding: 16px; margin: 24px 0; border-radius: 0 4px 4px 0;">
      <h3 style="margin: 0; color: #0f172a; font-size: 18px;">📚 ${courseTitle}</h3>
      <p style="margin: 8px 0 0 0; color: #475569; font-size: 14px;">This course has been automatically assigned to your account.</p>
    </div>

    <div style="background-color: #e0f2fe; border: 1px solid #bae6fd; padding: 16px; border-radius: 6px; margin: 24px 0;">
      <h4 style="margin: 0 0 12px 0; color: #0369a1; font-size: 15px;">How to Access Your Training</h4>
      <ol style="margin: 0; padding-left: 20px; font-size: 14px; color: #0f172a; line-height: 2;">
        <li>Click the <strong>"Go to Training Portal"</strong> button below</li>
        <li>Enter your <strong>NAFDAC email address</strong></li>
        <li>Check your inbox for a secure login link</li>
        <li>The course will appear on your <strong>Dashboard</strong> under "My Assigned Training"</li>
      </ol>
    </div>

    <p style="font-size: 14px; color: #64748b;">Please complete this training within the specified deadline. A certificate will be automatically issued upon successful completion.</p>
  `
  return getBaseTemplate(`Training Enrollment: ${courseTitle}`, content, { text: 'Go to Training Portal', url: loginUrl })
}
