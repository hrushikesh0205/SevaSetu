import PDFDocument from 'pdfkit';

function formatDate(value, includeTime = false) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

function slugify(value, fallback = 'report') {
  return String(value || fallback)
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .toLowerCase() || fallback;
}

function createPdfBuffer(buildFn) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48, bufferPages: true });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    buildFn(doc);
    doc.end();
  });
}

function drawHeader(doc, { eyebrow, title, subtitle }) {
  doc.roundedRect(48, 38, 500, 92, 18).fill('#eef2ff');
  doc.fillColor('#4338ca').fontSize(10).font('Helvetica-Bold').text(eyebrow, 72, 56);
  doc.fillColor('#111827').fontSize(24).font('Helvetica-Bold').text(title, 72, 72, { width: 440 });
  doc.fillColor('#4b5563').fontSize(10).font('Helvetica').text(subtitle, 72, 102, { width: 440 });
  doc.moveDown(2.8);
}

function ensureSpace(doc, neededHeight) {
  if (doc.y + neededHeight <= doc.page.height - 48) return;
  doc.addPage();
}

function drawMetaGrid(doc, items) {
  const cardWidth = 240;
  const cardHeight = 52;
  const startX = 48;
  let cursorY = doc.y;

  items.forEach((item, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = startX + column * (cardWidth + 20);
    const y = cursorY + row * (cardHeight + 12);

    if (column === 0) ensureSpace(doc, row * (cardHeight + 12) + cardHeight + 20);

    doc.roundedRect(x, y, cardWidth, cardHeight, 12).fillAndStroke('#ffffff', '#e5e7eb');
    doc.fillColor('#6b7280').fontSize(9).font('Helvetica-Bold').text(item.label, x + 14, y + 10, { width: 100 });
    doc.fillColor('#111827').fontSize(11).font('Helvetica').text(String(item.value || 'N/A'), x + 14, y + 24, { width: cardWidth - 28 });
  });

  doc.y = cursorY + Math.ceil(items.length / 2) * (cardHeight + 12) + 8;
}

function drawMetricCards(doc, metrics) {
  const startX = 48;
  const totalWidth = 500;
  const gap = 12;
  const cardWidth = (totalWidth - gap * (metrics.length - 1)) / metrics.length;
  const y = doc.y;
  const colors = ['#ecfeff', '#ecfdf5', '#eff6ff', '#faf5ff'];
  const strokes = ['#a5f3fc', '#86efac', '#bfdbfe', '#d8b4fe'];

  ensureSpace(doc, 80);
  metrics.forEach((metric, index) => {
    const x = startX + index * (cardWidth + gap);
    doc.roundedRect(x, y, cardWidth, 62, 14).fillAndStroke(colors[index % colors.length], strokes[index % strokes.length]);
    doc.fillColor('#6b7280').fontSize(9).font('Helvetica-Bold').text(metric.label, x + 12, y + 12, { width: cardWidth - 24 });
    doc.fillColor('#111827').fontSize(18).font('Helvetica-Bold').text(String(metric.value ?? '0'), x + 12, y + 28, { width: cardWidth - 24 });
  });
  doc.y = y + 78;
}

function drawSection(doc, title, body) {
  if (!body) return;
  ensureSpace(doc, 60);
  doc.fillColor('#111827').fontSize(13).font('Helvetica-Bold').text(title, 48, doc.y);
  doc.moveDown(0.35);
  doc.fillColor('#374151').fontSize(10.5).font('Helvetica').text(String(body), 48, doc.y, {
    width: 500,
    align: 'left',
  });
  doc.moveDown(1.2);
}

function drawBulletList(doc, title, items) {
  if (!Array.isArray(items) || items.length === 0) return;
  ensureSpace(doc, 50 + items.length * 16);
  doc.fillColor('#111827').fontSize(13).font('Helvetica-Bold').text(title, 48, doc.y);
  doc.moveDown(0.4);
  items.forEach((item) => {
    doc.fillColor('#4f46e5').fontSize(11).font('Helvetica-Bold').text('•', 54, doc.y + 1);
    doc.fillColor('#374151').fontSize(10.5).font('Helvetica').text(String(item), 68, doc.y, { width: 480 });
    doc.moveDown(0.45);
  });
  doc.moveDown(0.8);
}

function drawRecommendationCards(doc, recommendations) {
  if (!Array.isArray(recommendations) || recommendations.length === 0) return;
  doc.fillColor('#111827').fontSize(13).font('Helvetica-Bold').text('Recommended Actions', 48, doc.y);
  doc.moveDown(0.5);

  recommendations.forEach((item) => {
    ensureSpace(doc, 86);
    const y = doc.y;
    doc.roundedRect(48, y, 500, 70, 12).fillAndStroke('#ffffff', '#e5e7eb');
    doc.fillColor('#4338ca').fontSize(9).font('Helvetica-Bold').text(String(item.priority || 'medium').toUpperCase(), 62, y + 12);
    doc.fillColor('#111827').fontSize(11).font('Helvetica-Bold').text(item.issue || 'Operational issue', 124, y + 11, { width: 400 });
    doc.fillColor('#374151').fontSize(10).font('Helvetica').text(item.recommendation || 'Define mitigation step', 62, y + 28, { width: 470 });
    doc.fillColor('#6b7280').fontSize(9).font('Helvetica').text(`Owner: ${item.owner || 'NGO team'}   Timeline: ${item.timeline || 'Next cycle'}`, 62, y + 53, { width: 470 });
    doc.y = y + 82;
  });
}

function drawBarChart(doc, title, items, options = {}) {
  if (!Array.isArray(items) || items.length === 0) return;
  ensureSpace(doc, 80 + items.length * 24);
  const chartX = 48;
  const chartWidth = 500;
  const barStartX = 210;
  const barMaxWidth = 310;
  const max = Math.max(1, ...items.map((item) => Number(item.value) || 0));
  const color = options.color || '#10b981';

  doc.fillColor('#111827').fontSize(13).font('Helvetica-Bold').text(title, chartX, doc.y);
  doc.moveDown(0.5);

  items.forEach((item) => {
    ensureSpace(doc, 24);
    const y = doc.y;
    const value = Number(item.value) || 0;
    const width = Math.max(6, (value / max) * barMaxWidth);
    doc.fillColor('#374151').fontSize(9.5).font('Helvetica').text(String(item.label), chartX, y + 3, { width: 150 });
    doc.roundedRect(barStartX, y + 2, barMaxWidth, 12, 6).fill('#e5e7eb');
    doc.roundedRect(barStartX, y + 2, width, 12, 6).fill(color);
    doc.fillColor('#111827').fontSize(9.5).font('Helvetica-Bold').text(`${value}${options.unit || ''}`, 526, y + 2, { width: 26, align: 'right' });
    doc.y = y + 22;
  });
  doc.moveDown(0.6);
}

function drawVolunteerTable(doc, volunteers) {
  if (!Array.isArray(volunteers) || volunteers.length === 0) return;
  ensureSpace(doc, 70);
  doc.fillColor('#111827').fontSize(13).font('Helvetica-Bold').text('Volunteer Roster', 48, doc.y);
  doc.moveDown(0.45);

  const columns = [
    { key: 'volunteerName', label: 'Name', width: 135 },
    { key: 'volunteerEmail', label: 'Email', width: 155 },
    { key: 'status', label: 'Status', width: 65 },
    { key: 'appliedRole', label: 'Applied', width: 70 },
    { key: 'offeredRole', label: 'Offered', width: 75 },
  ];

  const drawHeaderRow = () => {
    const y = doc.y;
    let x = 48;
    doc.roundedRect(48, y, 500, 22, 8).fill('#f3f4f6');
    columns.forEach((column) => {
      doc.fillColor('#374151').fontSize(8.5).font('Helvetica-Bold').text(column.label, x + 6, y + 7, { width: column.width - 12 });
      x += column.width;
    });
    doc.y = y + 28;
  };

  drawHeaderRow();
  volunteers.forEach((volunteer, index) => {
    ensureSpace(doc, 22);
    if (doc.y > doc.page.height - 70) {
      doc.addPage();
      drawHeaderRow();
    }
    const y = doc.y;
    let x = 48;
    if (index % 2 === 0) {
      doc.roundedRect(48, y - 2, 500, 20, 0).fill('#fcfcfd');
    }
    columns.forEach((column) => {
      doc.fillColor('#111827').fontSize(8.5).font('Helvetica').text(String(volunteer[column.key] || '—'), x + 6, y + 4, {
        width: column.width - 10,
        ellipsis: true,
      });
      x += column.width;
    });
    doc.y = y + 20;
  });
  doc.moveDown(0.8);
}

export async function generateNgoEventReportPdf(bundle) {
  return createPdfBuffer((doc) => {
    const title = bundle.eventTitle || bundle.eventData?.title || 'Event Report';
    drawHeader(doc, {
      eyebrow: 'NGO EVENT REPORT',
      title,
      subtitle: `Generated on ${formatDate(new Date(), true)} · Coordinator ${bundle.coordinatorName || 'Not assigned'}`,
    });

    drawMetaGrid(doc, [
      { label: 'Event Date', value: formatDate(bundle.eventDate || bundle.eventData?.date) },
      { label: 'Location', value: bundle.eventLocation || bundle.eventData?.location || 'N/A' },
      { label: 'Mode', value: bundle.eventMode || bundle.eventData?.mode || 'N/A' },
      { label: 'Coordinator', value: bundle.coordinatorName || 'N/A' },
      { label: 'Coordinator Email', value: bundle.coordinatorEmail || 'N/A' },
      { label: 'Report Sent', value: formatDate(bundle.sentAt || bundle.createdAt, true) },
    ]);

    drawMetricCards(doc, [
      { label: 'Registered', value: bundle.analytics?.totalRegistered || 0 },
      { label: 'Attended', value: bundle.analytics?.attended || 0 },
      { label: 'Attendance', value: `${bundle.analytics?.attendancePercent || 0}%` },
      { label: 'Participated', value: bundle.totalVolunteersParticipated || 0 },
    ]);

    drawBarChart(doc, 'Attendance Snapshot', [
      { label: 'Registered', value: bundle.analytics?.totalRegistered || 0 },
      { label: 'Attended', value: bundle.analytics?.attended || 0 },
      { label: 'Absent', value: bundle.analytics?.absent || 0 },
      { label: 'Pending', value: bundle.analytics?.pending || 0 },
    ], { color: '#7c3aed' });

    drawSection(doc, 'Executive Summary', bundle.summary || bundle.eventDescription || 'No coordinator summary submitted.');
    drawSection(doc, 'Activities Conducted', bundle.activitiesConducted);
    drawSection(doc, 'Challenges Faced', bundle.challengesFaced);
    drawSection(doc, 'Impact Created', bundle.impactCreated);
    drawSection(doc, 'Volunteer Performance Notes', bundle.volunteerPerformanceNotes);
    drawSection(doc, 'Suggestions For Future', bundle.suggestionsForFuture);

    if (bundle.feedbackSummary) {
      drawMetricCards(doc, [
        { label: 'Feedback Entries', value: bundle.feedbackSummary.totalFeedbacks || 0 },
        { label: 'Average Rating', value: bundle.feedbackSummary.averageRating ?? 'N/A' },
      ]);
    }

    drawVolunteerTable(doc, bundle.volunteerRegistrations || []);
  });
}

export async function generateNgoImprovementReportPdf(savedReport) {
  return createPdfBuffer((doc) => {
    const eventSnapshot = savedReport.eventSnapshot || {};
    drawHeader(doc, {
      eyebrow: 'EVENT IMPROVEMENT REPORT',
      title: eventSnapshot.title || 'Strategic Improvement Overview',
      subtitle: `Saved on ${formatDate(savedReport.generatedAt, true)} · Provider ${savedReport.provider || 'gemini'}`,
    });

    const analysis = savedReport.analysis || {};
    const kpis = analysis.kpis || {};

    drawMetaGrid(doc, [
      { label: 'Event Date', value: formatDate(eventSnapshot.date) },
      { label: 'Location', value: eventSnapshot.location || 'N/A' },
      { label: 'Mode', value: eventSnapshot.mode || 'N/A' },
      { label: 'Saved', value: formatDate(savedReport.generatedAt, true) },
    ]);

    drawMetricCards(doc, [
      { label: 'Health Score', value: `${analysis.overallHealthScore || 0}/100` },
      { label: 'Avg Attendance', value: `${kpis.avgAttendanceRate || 0}%` },
      { label: 'Events Analyzed', value: kpis.totalEventsAnalyzed || 0 },
      { label: 'Volunteers Reached', value: kpis.totalVolunteersReached || 0 },
    ]);

    drawSection(doc, 'Executive Summary', analysis.executiveSummary || 'No summary available.');

    drawBarChart(
      doc,
      'Attendance Breakdown',
      savedReport.chartData?.attendanceBreakdown || [],
      { color: '#10b981' }
    );

    drawBarChart(
      doc,
      'Volunteer Status Distribution',
      savedReport.chartData?.volunteerStatusDistribution || [],
      { color: '#4f46e5' }
    );

    drawBulletList(doc, 'Top Issues', analysis.topIssues || []);
    drawRecommendationCards(doc, analysis.recommendations || []);
  });
}

export function buildVolunteerCsv(volunteers = []) {
  const headers = ['Name', 'Email', 'AppliedRole', 'OfferedRole', 'Status', 'RegisteredDate', 'AttendedAt'];
  const escapeValue = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const rows = volunteers.map((item) => [
    item.volunteerName,
    item.volunteerEmail,
    item.appliedRole,
    item.offeredRole,
    item.status,
    formatDate(item.registeredAt),
    formatDate(item.attendedAt, true),
  ].map(escapeValue).join(','));

  return `${headers.join(',')}\n${rows.join('\n')}`;
}

export { formatDate, slugify };