const GEMINI_API_VERSION = process.env.GEMINI_API_VERSION || 'v1beta';
const GEMINI_API_BASE = `https://generativelanguage.googleapis.com/${GEMINI_API_VERSION}/models`;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const REFINE_REPORT_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    summary: { type: 'string' },
    totalVolunteersParticipated: { type: 'integer' },
    activitiesConducted: { type: 'string' },
    challengesFaced: { type: 'string' },
    impactCreated: { type: 'string' },
    volunteerPerformanceNotes: { type: 'string' },
    suggestionsForFuture: { type: 'string' },
  },
  required: [
    'summary',
    'totalVolunteersParticipated',
    'activitiesConducted',
    'challengesFaced',
    'impactCreated',
    'volunteerPerformanceNotes',
    'suggestionsForFuture',
  ],
};

const NGO_IMPROVEMENT_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    overallHealthScore: { type: 'number' },
    executiveSummary: { type: 'string' },
    topIssues: {
      type: 'array',
      items: { type: 'string' },
    },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          priority: { type: 'string', enum: ['high', 'medium', 'low'] },
          issue: { type: 'string' },
          recommendation: { type: 'string' },
          owner: { type: 'string' },
          timeline: { type: 'string' },
        },
        required: ['priority', 'issue', 'recommendation', 'owner', 'timeline'],
      },
    },
    kpis: {
      type: 'object',
      additionalProperties: false,
      properties: {
        avgAttendanceRate: { type: 'number' },
        totalEventsAnalyzed: { type: 'integer' },
        totalVolunteersReached: { type: 'integer' },
        avgVolunteerParticipation: { type: 'number' },
      },
      required: [
        'avgAttendanceRate',
        'totalEventsAnalyzed',
        'totalVolunteersReached',
        'avgVolunteerParticipation',
      ],
    },
  },
  required: [
    'overallHealthScore',
    'executiveSummary',
    'topIssues',
    'recommendations',
    'kpis',
  ],
};

function buildRefinePrompt({ eventData, reportDraft }) {
  return `You are an event report editor for NGO operations.

Task:
- Refine language and structure of this coordinator report.
- Preserve original meaning and facts.
- DO NOT add any new suggestions, recommendations, numbers, or facts.
- If a section is empty, keep it empty.
- Return exactly one valid JSON object.
- Do not wrap the JSON in markdown fences.

Return exact schema:
{
  "summary": string,
  "totalVolunteersParticipated": number,
  "activitiesConducted": string,
  "challengesFaced": string,
  "impactCreated": string,
  "volunteerPerformanceNotes": string,
  "suggestionsForFuture": string
}

Event:
${JSON.stringify(eventData, null, 2)}

Report draft:
${JSON.stringify(reportDraft, null, 2)}
`;
}

function buildNgoImprovementPrompt(payload) {
  const { ngoContext, reports } = payload;
  return `You are an NGO strategic improvement analyst.

Analyze historical event reports and generate an improvement report.
Use ONLY the provided data.
Return exactly one valid JSON object in this schema:
{
  "overallHealthScore": number,
  "executiveSummary": string,
  "topIssues": [string],
  "recommendations": [
    {
      "priority": "high|medium|low",
      "issue": string,
      "recommendation": string,
      "owner": string,
      "timeline": string
    }
  ],
  "kpis": {
    "avgAttendanceRate": number,
    "totalEventsAnalyzed": number,
    "totalVolunteersReached": number,
    "avgVolunteerParticipation": number
  }
}

NGO Context:
${JSON.stringify(ngoContext, null, 2)}

Reports:
${JSON.stringify(reports, null, 2)}
`;
}

function tryParseJsonObject(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function stripMarkdownCodeFence(text) {
  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return fencedMatch ? fencedMatch[1].trim() : text.trim();
}

function extractBalancedJsonObject(text) {
  for (let start = 0; start < text.length; start += 1) {
    if (text[start] !== '{') continue;

    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let index = start; index < text.length; index += 1) {
      const char = text[index];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (char === '\\') {
        escaped = true;
        continue;
      }

      if (char === '"') {
        inString = !inString;
        continue;
      }

      if (inString) continue;

      if (char === '{') depth += 1;
      if (char === '}') depth -= 1;

      if (depth === 0) {
        const candidate = text.slice(start, index + 1);
        const parsed = tryParseJsonObject(candidate);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
        break;
      }
    }
  }

  return null;
}

function parseFirstJsonObject(text) {
  if (!text || typeof text !== 'string') return null;

  const directParsed = tryParseJsonObject(text.trim());
  if (directParsed && typeof directParsed === 'object' && !Array.isArray(directParsed)) {
    return directParsed;
  }

  const unfencedText = stripMarkdownCodeFence(text);
  const unfencedParsed = tryParseJsonObject(unfencedText);
  if (unfencedParsed && typeof unfencedParsed === 'object' && !Array.isArray(unfencedParsed)) {
    return unfencedParsed;
  }

  return extractBalancedJsonObject(unfencedText);
}

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();
}

function normalizeEventAnalysis(output) {
  const safe = output || {};
  const clampScore = Number.isFinite(Number(safe.overallScore))
    ? Math.min(100, Math.max(0, Number(safe.overallScore)))
    : 0;

  return {
    overallScore: clampScore,
    strengths: Array.isArray(safe.strengths) ? safe.strengths.slice(0, 5) : [],
    improvements: Array.isArray(safe.improvements) ? safe.improvements.slice(0, 7) : [],
    riskFlags: Array.isArray(safe.riskFlags) ? safe.riskFlags.slice(0, 5) : [],
    summary: typeof safe.summary === 'string' ? safe.summary : 'No summary generated.',
    actionPlan: Array.isArray(safe.actionPlan)
      ? safe.actionPlan.slice(0, 7).map((item) => ({
          priority: ['high', 'medium', 'low'].includes(item?.priority) ? item.priority : 'medium',
          action: item?.action || 'Define next action',
          owner: item?.owner || 'Coordinator',
          timeline: item?.timeline || 'Next event cycle',
        }))
      : [],
  };
}

function normalizeRefinedDraft(output, original) {
  const safe = output || {};
  const parsedVolunteers = Number(safe.totalVolunteersParticipated);
  return {
    summary: typeof safe.summary === 'string' ? safe.summary.trim() : (original.summary || ''),
    totalVolunteersParticipated: Number.isFinite(parsedVolunteers) ? parsedVolunteers : (Number(original.totalVolunteersParticipated) || 0),
    activitiesConducted: typeof safe.activitiesConducted === 'string' ? safe.activitiesConducted.trim() : (original.activitiesConducted || ''),
    challengesFaced: typeof safe.challengesFaced === 'string' ? safe.challengesFaced.trim() : (original.challengesFaced || ''),
    impactCreated: typeof safe.impactCreated === 'string' ? safe.impactCreated.trim() : (original.impactCreated || ''),
    volunteerPerformanceNotes: typeof safe.volunteerPerformanceNotes === 'string' ? safe.volunteerPerformanceNotes.trim() : (original.volunteerPerformanceNotes || ''),
    suggestionsForFuture: typeof safe.suggestionsForFuture === 'string' ? safe.suggestionsForFuture.trim() : (original.suggestionsForFuture || ''),
  };
}

function normalizeNgoImprovement(output, fallbackStats) {
  const safe = output || {};
  const score = Number(safe.overallHealthScore);
  return {
    overallHealthScore: Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0,
    executiveSummary: typeof safe.executiveSummary === 'string' ? safe.executiveSummary : 'Improvement report generated.',
    topIssues: Array.isArray(safe.topIssues) ? safe.topIssues.slice(0, 8) : [],
    recommendations: Array.isArray(safe.recommendations)
      ? safe.recommendations.slice(0, 10).map((r) => ({
          priority: ['high', 'medium', 'low'].includes(r?.priority) ? r.priority : 'medium',
          issue: r?.issue || 'Operational issue',
          recommendation: r?.recommendation || 'Define mitigation step',
          owner: r?.owner || 'NGO Operations Team',
          timeline: r?.timeline || 'Next quarter',
        }))
      : [],
    kpis: {
      avgAttendanceRate: Number(safe?.kpis?.avgAttendanceRate) || fallbackStats.avgAttendanceRate || 0,
      totalEventsAnalyzed: Number(safe?.kpis?.totalEventsAnalyzed) || fallbackStats.totalEventsAnalyzed || 0,
      totalVolunteersReached: Number(safe?.kpis?.totalVolunteersReached) || fallbackStats.totalVolunteersReached || 0,
      avgVolunteerParticipation: Number(safe?.kpis?.avgVolunteerParticipation) || fallbackStats.avgVolunteerParticipation || 0,
    },
  };
}

async function callGeminiJson(prompt, responseJsonSchema) {
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is missing in environment');
  }

  const url = `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseJsonSchema,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const text = extractGeminiText(data);
  const parsed = parseFirstJsonObject(text);
  if (!parsed) {
    const finishReason = data?.candidates?.[0]?.finishReason;
    const finishMessage = data?.candidates?.[0]?.finishMessage;
    const promptBlockReason = data?.promptFeedback?.blockReason;
    const responsePreview = text ? text.slice(0, 400) : JSON.stringify(data).slice(0, 400);
    throw new Error(
      `Gemini returned invalid JSON output. finishReason=${finishReason || 'unknown'}; promptBlockReason=${promptBlockReason || 'none'}; finishMessage=${finishMessage || 'none'}; preview=${responsePreview}`
    );
  }
  return parsed;
}

async function callLangChainJsonIfAvailable(prompt) {
  try {
    const { ChatGoogleGenerativeAI } = await import('@langchain/google-genai');
    const model = new ChatGoogleGenerativeAI({
      model: GEMINI_MODEL,
      apiKey: process.env.GOOGLE_GEMINI_API_KEY || process.env.GEMINI_API_KEY,
      temperature: 0.2,
    });

    const response = await model.invoke(prompt);
    const text = typeof response?.content === 'string'
      ? response.content
      : Array.isArray(response?.content)
      ? response.content.map((c) => c?.text || '').join('\n')
      : '';

    const parsed = parseFirstJsonObject(text);
    if (!parsed) throw new Error('LangChain/Gemini returned invalid JSON output');
    return parsed;
  } catch (err) {
    throw new Error(`LangChain path unavailable: ${err.message}`);
  }
}

async function runJsonGeneration(prompt, responseJsonSchema) {
  if ((process.env.USE_LANGCHAIN || '').toLowerCase() === 'true') {
    try {
      const parsed = await callLangChainJsonIfAvailable(prompt);
      return { parsed, provider: 'langchain-gemini' };
    } catch {
      const parsed = await callGeminiJson(prompt, responseJsonSchema);
      return { parsed, provider: 'gemini-direct-fallback' };
    }
  }
  const parsed = await callGeminiJson(prompt, responseJsonSchema);
  return { parsed, provider: 'gemini-direct' };
}

export async function refineCoordinatorReportDraft(payload) {
  const prompt = buildRefinePrompt(payload);
  const { parsed, provider } = await runJsonGeneration(prompt, REFINE_REPORT_JSON_SCHEMA);
  return {
    provider,
    refined: normalizeRefinedDraft(parsed, payload.reportDraft || {}),
  };
}

export async function analyzeNgoImprovement(payload, fallbackStats = {}) {
  const prompt = buildNgoImprovementPrompt(payload);
  const { parsed, provider } = await runJsonGeneration(prompt, NGO_IMPROVEMENT_JSON_SCHEMA);
  return {
    provider,
    analysis: normalizeNgoImprovement(parsed, fallbackStats),
  };
}

export async function analyzeEventQuality(payload) {
  // Backward compatibility for previous callers.
  const { reportDraft, eventData } = payload;
  const { refined, provider } = await refineCoordinatorReportDraft({ eventData, reportDraft });
  return {
    provider,
    analysis: normalizeEventAnalysis({
      overallScore: 0,
      strengths: [],
      improvements: [],
      riskFlags: [],
      summary: refined.summary,
      actionPlan: [],
    }),
  };
}
