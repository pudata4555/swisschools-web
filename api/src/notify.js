/**
 * Telling people the things they would otherwise have to ask about.
 *
 * Three rules hold everywhere here:
 *
 *  - Notifying never breaks the thing that triggered it. A failed email must
 *    not fail an application update, so every send is caught and logged.
 *  - Every notification is written to the message log, so the conversation
 *    with a student includes what the system told them, not only what a
 *    counsellor typed. Those rows carry no sentById, which is how an
 *    automatic message is distinguished from a person's.
 *  - Nothing is sent twice for one event. Callers pass the change, not a
 *    schedule.
 */
import { prisma } from './prisma.js';
import { sendMail } from './mailer.js';

const SITE = process.env.SITE_ORIGIN || 'https://swisschools.com';

/** How each application status reads to a student. */
const STATUS_TEXT = {
  SUBMITTED: 'has been submitted to the university',
  UNDER_REVIEW: 'is being reviewed by the university',
  DOCUMENTS_REQUESTED: 'needs more documents from you',
  OFFER_RECEIVED: 'has an offer',
  OFFER_ACCEPTED: 'is confirmed — the offer has been accepted',
  REJECTED: 'was not successful this time',
  VISA_APPLIED: 'has moved to the visa stage',
  ENROLLED: 'is complete — you are enrolled',
  WITHDRAWN: 'has been withdrawn',
};

async function deliver({ to, subject, text, studentId = null, enquiryId = null }) {
  let failed = false;
  let failReason = null;
  if (!to) {
    failed = true;
    failReason = 'No email address on file.';
  } else {
    try {
      await sendMail({ to, subject, text });
    } catch (err) {
      failed = true;
      failReason = String(err?.message || err).slice(0, 300);
      console.error('[notify] could not send:', failReason);
    }
  }

  try {
    await prisma.message.create({
      data: {
        studentId, enquiryId,
        channel: 'EMAIL',
        direction: 'OUT',
        subject: subject.slice(0, 200),
        body: text,
        failed,
        failReason,
        sentById: null,
      },
    });
  } catch (err) {
    console.error('[notify] could not record the message:', err?.message || err);
  }
  return { failed, failReason };
}

/** Who should hear about a student's file: their counsellor, else the admins. */
async function staffFor(counsellorId) {
  if (counsellorId) {
    const one = await prisma.user.findFirst({
      where: { id: counsellorId, active: true },
      select: { email: true, fullName: true },
    });
    if (one?.email) return [one];
  }
  return prisma.user.findMany({
    where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] }, active: true },
    select: { email: true, fullName: true },
  });
}

/** A student's application moved. Tell the student. */
export async function notifyApplicationStatus({ applicationId, toStatus, note }) {
  try {
    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      select: {
        id: true, reference: true, status: true,
        student: { select: { id: true, email: true, fullName: true } },
        programme: { select: { name: true, university: { select: { name: true } } } },
      },
    });
    if (!app?.student) return;

    const what = STATUS_TEXT[toStatus] || `is now ${String(toStatus).replace(/_/g, ' ').toLowerCase()}`;
    const first = app.student.fullName?.split(' ')[0] || 'there';
    const lines = [
      `Hi ${first},`,
      '',
      `Your application ${app.reference} for ${app.programme.name} at ${app.programme.university?.name} ${what}.`,
    ];
    if (note) lines.push('', note);
    lines.push(
      '',
      toStatus === 'DOCUMENTS_REQUESTED'
        ? `Please check what is needed here: ${SITE}/dashboard/applications`
        : `You can see the detail here: ${SITE}/dashboard/applications`,
      '',
      'SwisSchools',
    );

    await deliver({
      to: app.student.email,
      subject: `Your application ${app.reference} — ${String(toStatus).replace(/_/g, ' ').toLowerCase()}`,
      text: lines.join('\n'),
      studentId: app.student.id,
    });
  } catch (err) {
    console.error('[notify] application status:', err?.message || err);
  }
}

/** A student sent a document. Tell whoever has to look at it. */
export async function notifyDocumentUploaded({ documentId }) {
  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: {
        id: true, kind: true, originalName: true,
        student: { select: { id: true, fullName: true, email: true } },
        application: { select: { reference: true, counsellorId: true } },
        uploadedBy: { select: { fullName: true, role: true, agency: { select: { name: true } } } },
      },
    });
    if (!doc) return;
    // The role check's temporary accounts: nobody needs an email about those.
    if (doc.student.email?.endsWith('@test.invalid')) return;

    const staff = await staffFor(doc.application?.counsellorId);
    if (!staff.length) return;

    const text = [
      doc.uploadedBy?.role === 'PARTNER'
        ? `${doc.uploadedBy.fullName}${doc.uploadedBy.agency ? ` (${doc.uploadedBy.agency.name})` : ''} has sent a document for ${doc.student.fullName}.`
        : `${doc.student.fullName} has sent a document.`,
      '',
      `Type: ${doc.kind}`,
      `File: ${doc.originalName}`,
      doc.application ? `Application: ${doc.application.reference}` : null,
      '',
      `Review it here: ${SITE}/admin/documents`,
    ]
      .filter(Boolean)
      .join('\n');

    for (const person of staff) {
      await deliver({
        to: person.email,
        subject: `Document from ${doc.student.fullName}`,
        text,
        studentId: doc.student.id,
      });
    }
  } catch (err) {
    console.error('[notify] document uploaded:', err?.message || err);
  }
}

/**
 * A new enquiry came in. Tell whoever it was routed to (the counsellor and the
 * branch's managers) and the admins, so it does not sit unseen.
 */
export async function notifyNewLead({ enquiryId }) {
  try {
    const lead = await prisma.enquiry.findUnique({
      where: { id: enquiryId },
      select: {
        id: true, name: true, email: true, phone: true, country: true, city: true, source: true, message: true,
        branchId: true, branch: { select: { name: true } }, owner: { select: { email: true, fullName: true, active: true } },
      },
    });
    if (!lead) return;

    const people = await prisma.user.findMany({
      where: {
        active: true,
        OR: [
          { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
          ...(lead.branchId ? [{ role: 'BRANCH_MANAGER', branchId: lead.branchId }] : []),
        ],
      },
      select: { email: true },
    });
    const admins = [...new Set([...(lead.owner?.active ? [lead.owner.email] : []), ...people.map((p) => p.email)])].map((email) => ({ email }));
    if (!admins.length) return;

    const text = [
      `New enquiry from ${lead.name}.`,
      '',
      `Email: ${lead.email}`,
      lead.phone ? `Phone: ${lead.phone}` : null,
      lead.city || lead.country ? `From: ${[lead.city, lead.country].filter(Boolean).join(', ')}` : null,
      lead.branch ? `Branch: ${lead.branch.name}` : 'Branch: none matched',
      lead.owner ? `Counsellor: ${lead.owner.fullName}` : 'Counsellor: not assigned yet',
      `Came in via: ${lead.source}`,
      lead.message ? `\n${lead.message}` : null,
      '',
      `Pick it up here: ${SITE}/admin/enquiries`,
    ]
      .filter(Boolean)
      .join('\n');

    for (const admin of admins) {
      await deliver({ to: admin.email, subject: `New enquiry — ${lead.name}`, text, enquiryId: lead.id });
    }
  } catch (err) {
    console.error('[notify] new lead:', err?.message || err);
  }
}
