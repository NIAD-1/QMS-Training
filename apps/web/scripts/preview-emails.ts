import fs from 'fs'
import path from 'path'
import { courseAssignmentTemplate, certificateIssuedTemplate, liveTrainingInviteTemplate } from '../src/lib/email-templates'

const assignmentHtml = courseAssignmentTemplate(
  'Adesanya Oluwaseun',
  'SOP ON STAKEHOLDERS ENGAGEMENT (SOP-005)',
  'https://qlms.netlify.app/courses/SOP-005'
)

const certHtml = certificateIssuedTemplate(
  'Adesanya Oluwaseun',
  'SOP ON STAKEHOLDERS ENGAGEMENT (SOP-005)',
  'NAFDAC-SOP-005-XYZ123',
  'https://qlms.netlify.app/verify/sample-token'
)

const inviteHtml = liveTrainingInviteTemplate(
  'Adesanya Oluwaseun',
  'QMS Internal Audit Training',
  new Date('2026-06-20T10:00:00Z'),
  'https://qlms.netlify.app/courses/AUDIT-101'
)

const combinedHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #e2e8f0; font-family: sans-serif; padding: 40px; }
    .preview-box { background: white; padding: 20px; border-radius: 8px; margin-bottom: 40px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
    h1 { color: #333; text-align: center; margin-bottom: 40px; }
    h2 { background: #f1f5f9; padding: 10px; border-radius: 4px; border-left: 4px solid #0f2d59; margin-top: 0; }
  </style>
</head>
<body>
  <h1>Email Template Previews</h1>
  
  <div class="preview-box">
    <h2>1. Course Assignment Email</h2>
    <iframe srcdoc='${assignmentHtml.replace(/'/g, "&#39;")}' width="100%" height="500px" style="border:none;"></iframe>
  </div>

  <div class="preview-box">
    <h2>2. Certificate Issued Email</h2>
    <iframe srcdoc='${certHtml.replace(/'/g, "&#39;")}' width="100%" height="500px" style="border:none;"></iframe>
  </div>

  <div class="preview-box">
    <h2>3. Live Training Invite Email</h2>
    <iframe srcdoc='${inviteHtml.replace(/'/g, "&#39;")}' width="100%" height="500px" style="border:none;"></iframe>
  </div>
</body>
</html>
`

fs.writeFileSync(path.join(process.cwd(), 'email-preview.html'), combinedHtml)
console.log('Preview generated at email-preview.html')
