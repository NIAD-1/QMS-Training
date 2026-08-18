module.exports=[2717,a=>a.a(async(b,c)=>{try{let b=await a.y("firebase-admin-a14c8a5423a75469/app");a.n(b),c()}catch(a){c(a)}},!0),4948,a=>a.a(async(b,c)=>{try{let b=await a.y("firebase-admin-a14c8a5423a75469/auth");a.n(b),c()}catch(a){c(a)}},!0),27817,a=>a.a(async(b,c)=>{try{let b=await a.y("firebase-admin-a14c8a5423a75469/firestore");a.n(b),c()}catch(a){c(a)}},!0),20437,a=>a.a(async(b,c)=>{try{var d=a.i(2717),e=a.i(4948),f=a.i(27817),g=b([d,e,f]);[d,e,f]=g.then?(await g)():g;let h=function(){if((0,d.getApps)().length>0)return(0,d.getApps)()[0];let a=process.env.FIREBASE_PROJECT_ID,b=process.env.FIREBASE_CLIENT_EMAIL,c=process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g,"\n");return a&&b&&c?(0,d.initializeApp)({credential:(0,d.cert)({projectId:a,clientEmail:b,privateKey:c})}):(console.warn("[firebase-admin] Missing credentials — running in demo mode."),(0,d.initializeApp)({projectId:"demo-qms-academy"}))}(),i=(0,e.getAuth)(h),j=(0,f.getFirestore)(h);a.s(["adminAuth",0,i,"adminDb",0,j]),c()}catch(a){c(a)}},!1),39632,a=>a.a(async(b,c)=>{try{a.i(70396);var d=a.i(73727),e=a.i(84136),f=b([e]);async function g(){let a=await (0,e.getCurrentUser)();return a||(0,d.redirect)("/login"),a}async function h(a){let b=await g();return a.includes(b.role)||(0,d.redirect)("/dashboard"),b}[e]=f.then?(await f)():f,a.s(["requireRole",0,h,"requireUser",0,g]),c()}catch(a){c(a)}},!1),13095,(a,b,c)=>{"use strict";function d(a){for(let b=0;b<a.length;b++){let c=a[b];if("function"!=typeof c)throw Object.defineProperty(Error(`A "use server" file can only export async functions, found ${typeof c}.
Read more: https://nextjs.org/docs/messages/invalid-use-server-value`),"__NEXT_ERROR_CODE",{value:"E352",enumerable:!1,configurable:!0})}}Object.defineProperty(c,"__esModule",{value:!0}),Object.defineProperty(c,"ensureServerEntryExports",{enumerable:!0,get:function(){return d}})},42e3,a=>{"use strict";let b=process.env.POWER_AUTOMATE_EMAIL_WEBHOOK_URL;async function c(a,c,d){if(!b)return console.warn("[Email] POWER_AUTOMATE_EMAIL_WEBHOOK_URL not configured — email skipped"),!1;try{let e=await fetch(b,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({to:a,subject:c,body:d})});if(!e.ok)return console.error(`[Email] Webhook returned ${e.status}: ${await e.text().catch(()=>"")}`),!1;return!0}catch(a){return console.error("[Email] Failed to call Power Automate webhook:",a),!1}}async function d(a,b,e,f,g,h={}){let i=new Date().toISOString(),j=await c(e,f,g);await a.collection("email_notifications").add({userId:b,recipientEmail:e,subject:f,body:g,status:j?"SENT":"FAILED",metadata:h,createdAt:i,updatedAt:i,processedAt:j?i:null})}a.s(["queueEmailNotification",0,d])},530,a=>{"use strict";let b="#0f2d59",c="#d4af37";function d(a,d,e){return`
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
  `;return d(`New Training Assignment: ${e}`,g,{text:"Log In & Go to Course",url:f})}])},52840,a=>a.a(async(b,c)=>{try{var d=a.i(20437),e=b([d]);async function f({action:a,entityType:b,entityId:c,actorUserId:e,metadata:g}){try{await d.adminDb.collection("audit_logs").add({action:a,entityType:b,entityId:c,actorUserId:e,metadata:g||null,createdAt:new Date().toISOString()})}catch(a){console.error("Failed to write audit log:",a)}}[d]=e.then?(await e)():e,a.s(["logAuditAction",0,f]),c()}catch(a){c(a)}},!1),5502,a=>a.a(async(b,c)=>{try{var d=a.i(37936),e=a.i(18558),f=a.i(20437),g=a.i(42e3),h=a.i(530),i=a.i(39632),j=a.i(52840),k=a.i(13095),l=b([f,i,j]);async function m(a,b,c,d){let g=await (0,i.requireUser)(),h=`${g.id}_${b}`,k=new Date().toISOString(),l=f.adminDb.collection("lesson_progress").doc(h),m=await l.get(),n={status:c,lastViewedAt:k,updatedAt:k};if(void 0!==d&&(n.watchSeconds=d),"COMPLETED"===c&&(n.completedAt=k),m.exists){let a=m.data()?.status;if("COMPLETED"===a&&"COMPLETED"!==c)return{success:!0,message:"Already completed"};await l.update(n)}else await l.set({userId:g.id,lessonId:b,courseId:a,watchSeconds:d??null,completedAt:"COMPLETED"===c?k:null,createdAt:k,...n});return await o(g.id,a),"COMPLETED"===c&&await (0,j.logAuditAction)({action:"LESSON_COMPLETED",entityType:"LESSON",entityId:b,actorUserId:g.id,metadata:{courseId:a,watchSeconds:d}}),(0,e.revalidatePath)("/courses"),{success:!0}}async function n(a,b,c){let d=await (0,i.requireUser)(),g=new Date().toISOString(),h=await f.adminDb.collection("assessments").doc(b).get();if(!h.exists)return{error:"Assessment not found"};let k=h.data(),l=0,m=k.questions.map(a=>{let b=c[a.id]||"",d=b===a.correctAnswer;return d&&l++,{questionId:a.id,selectedAnswer:b,isCorrect:d}}),n=k.questions.length>0?Math.round(l/k.questions.length*100):0,p=n>=k.passScore,q=(await f.adminDb.collection("assessment_attempts").where("userId","==",d.id).where("assessmentId","==",b).get()).size+1,r=await f.adminDb.collection("assessment_attempts").add({assessmentId:b,courseId:a,userId:d.id,attemptNumber:q,score:n,passed:p,answers:m,submittedAt:g,createdAt:g});return p&&await o(d.id,a),await (0,j.logAuditAction)({action:p?"ASSESSMENT_PASSED":"ASSESSMENT_FAILED",entityType:"ASSESSMENT",entityId:b,actorUserId:d.id,metadata:{courseId:a,score:n,attemptNumber:q}}),(0,e.revalidatePath)("/courses"),(0,e.revalidatePath)(`/courses/${a}`),{success:!0,passed:p,score:n,attemptId:r.id}}async function o(a,b){let c=await f.adminDb.collection("courses").doc(b).collection("modules").get(),d=0,e=0;for(let g of c.docs){let c=await f.adminDb.collection("courses").doc(b).collection("modules").doc(g.id).collection("lessons").where("isRequired","==",!0).get();for(let b of(d+=c.size,c.docs)){let c=await f.adminDb.collection("lesson_progress").doc(`${a}_${b.id}`).get();c.exists&&c.data()?.status==="COMPLETED"&&e++}}let g=await f.adminDb.collection("assessments").where("courseId","==",b).get(),h=!0,i=!0,k=!1;for(let b of g.docs){let c=b.data().stage||"MODULE_QUIZ",d=!(await f.adminDb.collection("assessment_attempts").where("userId","==",a).where("assessmentId","==",b.id).where("passed","==",!0).limit(1).get()).empty;"POST_TEST"===c?(k=!0,h=d):"MODULE_QUIZ"!==c||d||(i=!1)}let l=0===d||e>=d,m=i&&h,n=l&&m&&(d>0||k),o=await f.adminDb.collection("assignments").where("userId","==",a).where("courseId","==",b).limit(1).get();if(!o.empty){let c=o.docs[0],d=new Date().toISOString();if(n){let e=c.data().status;"COMPLETED"!==e&&(await c.ref.update({status:"COMPLETED",completedAt:d,updatedAt:d}),await (0,j.logAuditAction)({action:"COURSE_COMPLETED",entityType:"COURSE",entityId:b,actorUserId:a}))}else if(e>0){let a=c.data().status;"ASSIGNED"===a&&await c.ref.update({status:"IN_PROGRESS",updatedAt:d})}}n&&await p(a,b)}async function p(a,b){if(!(await f.adminDb.collection("certificates").where("userId","==",a).where("courseId","==",b).limit(1).get()).empty)return;let c=(await f.adminDb.collection("courses").doc(b).get()).data(),d=c?.certificateExpiryDays,e=new Date,i=d?new Date(e.getTime()+24*d*36e5).toISOString():null,k=`NAFDAC-${c?.code||"QMS"}-${Date.now().toString(36).toUpperCase()}`,l=crypto.randomUUID();await f.adminDb.collection("certificates").add({userId:a,courseId:b,certificateNumber:k,verificationToken:l,issuedAt:e.toISOString(),expiresAt:i,revokedAt:null,revokedById:null,createdAt:e.toISOString(),updatedAt:e.toISOString()}),await (0,j.logAuditAction)({action:"CERTIFICATE_ISSUED",entityType:"CERTIFICATE",entityId:k,actorUserId:a,metadata:{courseId:b}});let m=(await f.adminDb.collection("users").doc(a).get()).data();if(m?.email){let b=process.env.NEXT_PUBLIC_APP_URL?`${process.env.NEXT_PUBLIC_APP_URL}/verify/${l}`:`https://qlms.netlify.app/verify/${l}`,d=(0,h.certificateIssuedTemplate)(m.name||"Learner",c?.title??"QMS Course",k,b);await (0,g.queueEmailNotification)(f.adminDb,a,m.email,`Certificate Issued: ${c?.title??"QMS Course"}`,d,{certificateId:k})}}async function q(a,b,c){let d=await (0,i.requireUser)(),e=`${d.id}_${a}`,g=new Date().toISOString(),h=f.adminDb.collection("lesson_progress").doc(e),j=await h.get();if(j.exists){let a=j.data()?.status;"COMPLETED"!==a&&await h.update({watchSeconds:c,lastViewedAt:g,status:"IN_PROGRESS",updatedAt:g})}else await h.set({userId:d.id,lessonId:a,courseId:b,status:"IN_PROGRESS",watchSeconds:c,lastViewedAt:g,completedAt:null,createdAt:g,updatedAt:g});return{success:!0}}[f,i,j]=l.then?(await l)():l,(0,k.ensureServerEntryExports)([m,n,q]),(0,d.registerServerReference)(m,"78333b71c3bc4f5dd06c94cacaf1991e9d433b75c1",null),(0,d.registerServerReference)(n,"7000de887e372ce93badb04df26b28bd996d367392",null),(0,d.registerServerReference)(q,"70e86d519121cbed2d44d0bc19d9e57b58e87d1b87",null),a.s(["markLessonProgressAction",0,m,"submitAssessmentAction",0,n,"updateWatchProgressAction",0,q]),c()}catch(a){c(a)}},!1),54741,a=>a.a(async(b,c)=>{try{var d=a.i(5502),e=a.i(84136),f=b([d,e]);[d,e]=f.then?(await f)():f,a.s([]),c()}catch(a){c(a)}},!1),51428,a=>a.a(async(b,c)=>{try{var d=a.i(54741),e=a.i(5502),f=a.i(84136),g=b([d,e,f]);[d,e,f]=g.then?(await g)():g,a.s(["0051f3e2b3bfc5d6a4a8639b1031ea5fc7d84ead31",()=>f.$$RSC_SERVER_ACTION_1,"4014bae2ff9759aa2e4401db61cf8ea04911c94f6d",()=>f.$$RSC_SERVER_ACTION_0,"7000de887e372ce93badb04df26b28bd996d367392",()=>e.submitAssessmentAction,"70e86d519121cbed2d44d0bc19d9e57b58e87d1b87",()=>e.updateWatchProgressAction,"78333b71c3bc4f5dd06c94cacaf1991e9d433b75c1",()=>e.markLessonProgressAction]),c()}catch(a){c(a)}},!1)];

//# sourceMappingURL=%5Broot-of-the-server%5D__04qv_j4._.js.map