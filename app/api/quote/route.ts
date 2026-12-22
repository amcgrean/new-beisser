import { NextResponse } from "next/server";

const branchEmails: Record<string, string | undefined> = {
  grimes: process.env.QUOTE_EMAIL_GRIMES,
  coralville: process.env.QUOTE_EMAIL_CORALVILLE,
  "fort-dodge": process.env.QUOTE_EMAIL_FORT_DODGE,
  "birchwood-johnston": process.env.QUOTE_EMAIL_BIRCHWOOD,
};

const branchPhones: Record<string, string> = {
  grimes: "(515) 986-4422",
  coralville: "(319) 545-7120",
  "fort-dodge": "(515) 573-4166",
  "birchwood-johnston": "(515) 986-4422",
};

const branchLabels: Record<string, string> = {
  grimes: "Grimes (Main Yard)",
  coralville: "Coralville",
  "fort-dodge": "Fort Dodge",
  "birchwood-johnston": "Birchwood / Johnston (Showroom)",
};

// Hidden field on the form. People never see it; form-filling bots usually do.
const HONEYPOT_FIELD = "website";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trim a submitted value to a string of at most `max` characters. */
function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

async function sendEmail(apiKey: string, payload: Record<string, unknown>): Promise<boolean> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const branch = clean(body.branch, 40).toLowerCase() || "grimes";
    const phoneForBranch = branchPhones[branch] ?? branchPhones.grimes;

    // Bot filled the hidden field: answer like a success and send nothing.
    if (clean(body[HONEYPOT_FIELD], 200)) {
      return NextResponse.json({ ok: true, branchPhone: phoneForBranch });
    }

    const name = clean(body.name, 200);
    const email = clean(body.email, 254);
    if (!name || !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Name and a valid email are required." }, { status: 400 });
    }
    if (!(branch in branchLabels)) {
      return NextResponse.json({ error: "Unknown branch." }, { status: 400 });
    }

    const to = branchEmails[branch];
    if (!to) {
      return NextResponse.json({ error: "Missing branch email routing config." }, { status: 500 });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;
    const centralCc = process.env.QUOTE_EMAIL_CC;

    if (!resendApiKey || !fromEmail) {
      return NextResponse.json({ error: "Missing email provider environment config." }, { status: 500 });
    }

    const branchName = branchLabels[branch];
    const summary = `
Quote request received.

Name: ${name}
Company: ${clean(body.company, 200)}
Email: ${email}
Phone: ${clean(body.phone, 50)}
Branch: ${branchName}
Project type: ${clean(body.project_type, 100)}
Product category: ${clean(body.product_category, 100)}
Project description: ${clean(body.project_description, 5000)}
UTM source: ${clean(body.utm_source, 200)}
UTM medium: ${clean(body.utm_medium, 200)}
Referrer: ${clean(body.referrer, 500)}
Landing page: ${clean(body.landing_page, 500)}
Source page: ${clean(body.source_page, 500)}
`;

    const delivered = await sendEmail(resendApiKey, {
      from: fromEmail,
      to: [to],
      cc: centralCc ? [centralCc] : undefined,
      reply_to: email,
      subject: `New quote request: ${branchName}`,
      text: summary,
    });

    if (!delivered) {
      return NextResponse.json({ error: "Unable to submit quote request." }, { status: 502 });
    }

    // Confirmation to the submitter. It carries no text they typed, so the form
    // can't be used to send someone else an email with arbitrary content.
    await sendEmail(resendApiKey, {
      from: fromEmail,
      to: [email],
      reply_to: to,
      subject: `Your quote request has been received: ${branchName}`,
      text: `Thanks for contacting Beisser Lumber.\n\nWe received your quote request and will be in touch within 1 business day.\n\nBranch: ${branchName}\nBranch phone: ${phoneForBranch}\n`,
    }).catch(() => false);

    return NextResponse.json({ ok: true, branchPhone: phoneForBranch });
  } catch {
    return NextResponse.json({ error: "Unable to submit quote request." }, { status: 500 });
  }
}
