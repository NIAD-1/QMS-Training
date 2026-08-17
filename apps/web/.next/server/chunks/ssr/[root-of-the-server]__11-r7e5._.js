module.exports=[13095,(a,b,c)=>{"use strict";function d(a){for(let b=0;b<a.length;b++){let c=a[b];if("function"!=typeof c)throw Object.defineProperty(Error(`A "use server" file can only export async functions, found ${typeof c}.
Read more: https://nextjs.org/docs/messages/invalid-use-server-value`),"__NEXT_ERROR_CODE",{value:"E352",enumerable:!1,configurable:!0})}}Object.defineProperty(c,"__esModule",{value:!0}),Object.defineProperty(c,"ensureServerEntryExports",{enumerable:!0,get:function(){return d}})},95881,a=>a.a(async(b,c)=>{try{var d=a.i(37936),e=a.i(84136),f=a.i(13095),g=b([e]);async function h(a){return await (0,e.createSessionCookie)(a),{success:!0}}async function i(){return await (0,e.clearSessionCookie)(),{success:!0}}[e]=g.then?(await g)():g,(0,f.ensureServerEntryExports)([h,i]),(0,d.registerServerReference)(h,"40c5aaf3718a70d6466c664fb41fcc927a6bfe4198",null),(0,d.registerServerReference)(i,"0014e48332d02c2d06f0dcc5a3deeb3fac44ee13fe",null),a.s(["loginAction",0,h,"logoutAction",0,i]),c()}catch(a){c(a)}},!1),54799,(a,b,c)=>{b.exports=a.x("crypto",()=>require("crypto"))},42e3,a=>{"use strict";let b=process.env.POWER_AUTOMATE_EMAIL_WEBHOOK_URL;async function c(a,c,d){if(!b)return console.warn("[Email] POWER_AUTOMATE_EMAIL_WEBHOOK_URL not configured — email skipped"),!1;try{let e=await fetch(b,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({to:a,subject:c,body:d})});if(!e.ok)return console.error(`[Email] Webhook returned ${e.status}: ${await e.text().catch(()=>"")}`),!1;return!0}catch(a){return console.error("[Email] Failed to call Power Automate webhook:",a),!1}}async function d(a,b,e,f,g,h={}){let i=new Date().toISOString(),j=await c(e,f,g);await a.collection("email_notifications").add({userId:b,recipientEmail:e,subject:f,body:g,status:j?"SENT":"FAILED",metadata:h,createdAt:i,updatedAt:i,processedAt:j?i:null})}a.s(["queueEmailNotification",0,d])},530,a=>{"use strict";let b="#0f2d59",c="#d4af37";function d(a,d,e){return`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${a}</title>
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
          background-color: ${b};
          color: #ffffff;
          padding: 24px 32px;
          text-align: center;
          border-bottom: 4px solid ${c};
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
          background-color: #0f5132;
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
          ${d}
          
          ${e?`
            <div class="cta-container">
              <a href="${e.url}" class="cta-button">${e.text}</a>
            </div>
          `:""}
        </div>
        <div class="footer">
          <p>National Agency for Food and Drug Administration and Control</p>
          <p>Quality Management System Secretariat</p>
          <p style="margin-top: 12px; font-size: 11px;">This is an automated notification. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `}a.s(["certificateIssuedTemplate",0,function(a,c,e,f){let g=`
    <div style="text-align: center; margin-bottom: 24px;">
      <div style="background-color: #ecfdf5; color: #059669; display: inline-block; padding: 8px 16px; border-radius: 20px; font-weight: bold; font-size: 14px; border: 1px solid #a7f3d0;">
        Certificate Issued Successfully
      </div>
    </div>
    <p>Dear <strong>${a}</strong>,</p>
    <p>Congratulations on successfully completing the training course:</p>
    <p style="font-weight: 600; font-size: 18px; color: ${b}; text-align: center; margin: 24px 0;">${c}</p>
    <p>Your official Certificate of Completion has been generated and recorded in the central QMS registry.</p>
    <table style="width: 100%; border-collapse: collapse; margin: 24px 0; background-color: #f8fafc; border-radius: 6px; overflow: hidden; border: 1px solid #e2e8f0;">
      <tr>
        <td style="padding: 12px 16px; color: #64748b; font-size: 14px; border-bottom: 1px solid #e2e8f0;">Certificate ID</td>
        <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #0f172a; border-bottom: 1px solid #e2e8f0;">${e}</td>
      </tr>
      <tr>
        <td style="padding: 12px 16px; color: #64748b; font-size: 14px;">Issue Date</td>
        <td style="padding: 12px 16px; font-weight: 600; color: #0f172a;">${new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</td>
      </tr>
    </table>
    <p>You can view, download, or print your official certificate at any time using the link below.</p>
  `;return d(`Certificate Issued: ${c}`,g,{text:"View & Print Certificate",url:f})},"courseAssignmentTemplate",0,function(a,e,f){let g=`
    <h2 style="color: ${b}; margin-top: 0; font-size: 20px;">New Training Assigned</h2>
    <p>Dear <strong>${a}</strong>,</p>
    <p>You have been assigned a new mandatory training course on the NAFDAC QMS Training portal:</p>
    <div style="background-color: #f8fafc; border-left: 4px solid ${c}; padding: 16px; margin: 24px 0; border-radius: 0 4px 4px 0;">
      <h3 style="margin: 0; color: #0f172a; font-size: 18px;">${e}</h3>
    </div>
    
    <div style="background-color: #e0f2fe; border: 1px solid #bae6fd; padding: 16px; border-radius: 6px; margin: 24px 0;">
      <h4 style="margin: 0 0 12px 0; color: #0369a1; font-size: 15px;">Login Instructions</h4>
      <p style="margin: 0 0 8px 0; font-size: 14px; color: #0f172a;"><strong>Portal URL:</strong> <a href="https://qlms.netlify.app" style="color: #0284c7; text-decoration: none;">qlms.netlify.app</a></p>
      <p style="margin: 0; font-size: 14px; color: #0f172a;"><strong>Default Password:</strong> <code>Nafdac@2024</code></p>
      <p style="margin: 8px 0 0 0; font-size: 12px; color: #64748b;">(If you have already changed your password, please use your personalized password instead).</p>
    </div>

    <p>Please log in to the portal to review the course materials and complete any required assessments to ensure continuous compliance with QMS standards.</p>
  `;return d(`New Training Assignment: ${e}`,g,{text:"Log In & Go to Course",url:f})}])},53754,a=>a.a(async(b,c)=>{try{var d=a.i(95881),e=a.i(84136),f=a.i(40954),g=b([d,e,f]);[d,e,f]=g.then?(await g)():g,a.s([]),c()}catch(a){c(a)}},!1),11141,a=>a.a(async(b,c)=>{try{var d=a.i(53754),e=a.i(95881),f=a.i(84136),g=a.i(40954),h=b([d,e,f,g]);[d,e,f,g]=h.then?(await h)():h,a.s(["0014e48332d02c2d06f0dcc5a3deeb3fac44ee13fe",()=>e.logoutAction,"0051f3e2b3bfc5d6a4a8639b1031ea5fc7d84ead31",()=>f.$$RSC_SERVER_ACTION_1,"4014bae2ff9759aa2e4401db61cf8ea04911c94f6d",()=>f.$$RSC_SERVER_ACTION_0,"40346e0e01e82288d254e3456ffaa23227c74d9ad5",()=>g.deactivateUserAction,"4057e135c2520a180b13fd2ba1e607a008f8ed5a68",()=>g.activateUserAction,"406235bffce7dc419d66a67f43a9509c4ec6e1df80",()=>g.assignCourseToDepartmentAction,"4069639273826a9e12646f2499097bb639c93418e2",()=>g.createCourseAction,"4083ed49b76bf68a79a3eff334a7b74ae22b8152d1",()=>g.publishCourseAction,"409f373c34693860b294936fec91780e3a595ed0b0",()=>g.bulkCreateUsersAction,"40c9bd869d93c3a64924ecd3adbd2009a293c0f8ed",()=>g.archiveCourseAction,"40dae4b66bfd4e2d147efa2887c9c8ca7d83f9f348",()=>g.createUserAction,"40dfa3a9b8bb5bd5c24788e042e05ceb0f424ebf94",()=>g.assignCourseAction,"40fd1fad69352f75a955f94d072e92c536c54ccd52",()=>g.deleteCourseAction,"600cec9861a7e5cb31da570965dd119e1b50c5942d",()=>g.createModuleAction,"6024663da0c6487a78146e8cfc4b1c5d52e011a2f5",()=>g.updateCourseAction,"60721157cc49d16a0284264dff9036b792cb5165a0",()=>g.updateUserRoleAction,"60fb35cbd55637626c1fa5b34ba0d36f5ef7e1caf5",()=>g.updateCourseSettingsAction,"70255897fbcbdf5dbd8b2a83867ccc59578b479e3e",()=>g.createPrePostTestAction,"70c25f2d655f3587db469fa703bbc7cda1b704bcfd",()=>g.createLessonAction,"70cc77dedeb8c6598b174b2831c8161d5255c56e1e",()=>g.deleteLessonAction,"70fc8769a3195b58a4ed6fbcdd291f3ef7b2f4a92a",()=>g.createAssessmentAction,"78242e20e12b7a985d394bc45b6dff2e6e2a861248",()=>g.updateLessonAction]),c()}catch(a){c(a)}},!1),67185,a=>{a.v(a=>Promise.resolve().then(()=>a(20437)))}];

//# sourceMappingURL=%5Broot-of-the-server%5D__11-r7e5._.js.map