/**
 * LLM service: analyzes a call transcript and returns structured data.
 * Default: mock implementation (keyword + regex). Optional: real OpenAI via USE_OPENAI.
 * Swapping to OpenAI only requires implementing realAnalyzeTranscript and toggling here.
 */

const VALID_INTENTS = [
  'appointment_booking',
  'prescription_refill',
  'billing_question',
  'urgent_medical_issue',
  'general_inquiry',
];
const VALID_URGENCIES = ['low', 'medium', 'high'];

function detectIntent(text) {
  const t = text.toLowerCase();
  if (/\b(chest pain|shortness of breath|can'?t breathe|emergency|severe pain)\b/.test(t)) {
    return 'urgent_medical_issue';
  }
  if (/\b(appointment|schedule|book a visit|book an appointment)\b/.test(t)) {
    return 'appointment_booking';
  }
  if (/\b(refill|prescription|medication)\b/.test(t)) {
    return 'prescription_refill';
  }
  if (/\b(bill|billing|payment|insurance|charge|invoice)\b/.test(t)) {
    return 'billing_question';
  }
  if (/\b(urgent|asap|as soon as possible|time-?sensitive)\b/.test(t)) {
    return 'urgent_medical_issue';
  }
  return 'general_inquiry';
}

function extractName(text) {
  // Only use explicit name phrases so we never return "I'm having chest pain" as a name.
  // 1) "This is X" / "My name is X" / "Caller's name is X"
  const explicitRe = /(?:my name is|this is|caller'?s name is)\s+([A-Za-z][A-Za-z\s\-']+?)(?:\s*\.|,|\s+and|\s+my|\s+date\s+of|\s+i\s+need|$)/gi;
  const symptomLike = /\b(pain|breath|emergency|chest|shortness|severe)\b/i;
  let m;
  while ((m = explicitRe.exec(text)) !== null) {
    const name = m[1].trim();
    if (name.length > 0 && name.length < 100 && !symptomLike.test(name)) return name;
  }
  // 2) "Name: X"
  const nameLabelRe = /(?:name\s*:?\s*)([A-Za-z][A-Za-z\s\-']+?)(?:\s*\.|,|$)/i;
  m = text.match(nameLabelRe);
  if (m && m[1]) {
    const name = m[1].trim();
    if (name.length > 0 && name.length < 100 && !symptomLike.test(name)) return name;
  }
  // Do NOT use "I'm X" - it too often captures symptom phrases like "having chest pain".
  return null;
}

function extractDob(text) {
  // YYYY-MM-DD
  let m = text.match(/\b(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (m) {
    const d = new Date(m[0]);
    if (!Number.isNaN(d.getTime())) return m[0];
  }
  // MM/DD/YYYY
  m = text.match(/\b(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\/((19|20)\d{2})\b/);
  if (m) {
    const [, month, day, year] = m;
    const iso = `${year}-${month}-${day}`;
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) return iso;
  }
  return null;
}

function extractPhone(text) {
  const re = /(?:phone|number|call me at|reach me at)?\s*[\(\s]*(\d{3})[\)\s\-.]*(\d{3})[\s\-.]*(\d{4})\b/;
  const m = text.match(re);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

function detectUrgency(text, intent) {
  const t = text.toLowerCase();
  if (/\b(chest pain|shortness of breath|can'?t breathe|emergency|severe pain)\b/.test(t)) {
    return 'high';
  }
  if (
    intent === 'urgent_medical_issue' ||
    /\b(as soon as possible|asap|urgent|time-?sensitive)\b/.test(t)
  ) {
    return 'medium';
  }
  return 'low';
}

function buildSummary(intent, name, dob, phone) {
  const parts = [];
  const intentLabel = intent.replace(/_/g, ' ');
  parts.push(`Patient requested ${intentLabel}.`);
  if (name) parts.push(`Name: ${name}.`);
  if (dob) parts.push(`DOB: ${dob}.`);
  if (phone) parts.push(`Phone: ${phone}.`);
  return parts.join(' ').trim() || 'No structured information extracted.';
}

/**
 * Mock implementation: keyword + regex extraction. Output matches exact JSON schema.
 * @param {string} transcript
 * @returns {Promise<{ intent: string, name: string|null, dob: string|null, phone: string|null, summary: string, urgency: string }>}
 */
function mockAnalyzeTranscript(transcript) {
  const trimmed = transcript.trim();
  const intent = detectIntent(trimmed);
  const name = extractName(trimmed);
  const dob = extractDob(trimmed);
  const phone = extractPhone(trimmed);
  const urgency = detectUrgency(trimmed, intent);
  const summary = buildSummary(intent, name, dob, phone);

  return Promise.resolve({
    intent: VALID_INTENTS.includes(intent) ? intent : 'general_inquiry',
    name: name || null,
    dob: dob || null,
    phone: phone || null,
    summary,
    urgency: VALID_URGENCIES.includes(urgency) ? urgency : 'low',
  });
}

// Optional: real OpenAI implementation (commented out; enable when OPENAI_API_KEY is set)
// async function realAnalyzeTranscript(transcript) {
//   const OpenAI = require('openai');
//   const { getAnalyzePrompt } = require('../prompts/clinicPrompt');
//   const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
//   const { system, user } = getAnalyzePrompt(transcript);
//   const completion = await openai.chat.completions.create({
//     model: 'gpt-4o-mini',
//     messages: [
//       { role: 'system', content: system },
//       { role: 'user', content: user },
//     ],
//     response_format: { type: 'json_object' },
//   });
//   const raw = completion.choices[0]?.message?.content;
//   if (!raw) throw new Error('Empty OpenAI response');
//   const parsed = JSON.parse(raw);
//   return {
//     intent: VALID_INTENTS.includes(parsed.intent) ? parsed.intent : 'general_inquiry',
//     name: typeof parsed.name === 'string' ? parsed.name.trim() || null : null,
//     dob: typeof parsed.dob === 'string' ? parsed.dob.trim() || null : null,
//     phone: typeof parsed.phone === 'string' ? parsed.phone.trim() || null : null,
//     summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : 'No summary.',
//     urgency: VALID_URGENCIES.includes(parsed.urgency) ? parsed.urgency : 'low',
//   };
// }

/**
 * Analyzes a call transcript and returns structured analysis.
 * Uses mock by default; set USE_OPENAI=true and add openai dependency to use real API.
 * @param {string} transcript - Raw call transcript
 * @returns {Promise<{ intent: string, name: string|null, dob: string|null, phone: string|null, summary: string, urgency: string }>}
 */
async function analyzeTranscript(transcript) {
  // if (process.env.USE_OPENAI === 'true') return realAnalyzeTranscript(transcript);
  return mockAnalyzeTranscript(transcript);
}

module.exports = { analyzeTranscript };
