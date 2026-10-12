import { jsPDF } from 'jspdf';
import type { DetailedAttemptReport } from './realExamReportService';

const BRAND_COLOR = '#594fb6';

function sanitizeForFilename(input: string): string {
  return input
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .substring(0, 50);
}

export function generateAttemptPdfFilename(report: DetailedAttemptReport): string {
  const examName = sanitizeForFilename(report.exam_title) || 'Exam';
  const dateStr = report.attempt_date
    ? new Date(report.attempt_date).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0];
  return `Ofijan_Exam_Report_${examName}_${dateStr}.pdf`;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDurationLong(seconds: number): string {
  if (!seconds || seconds <= 0) return '0 seconds';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0 || parts.length === 0) parts.push(`${s}s`);
  return parts.join(' ');
}

function getResultColor(result: 'Passed' | 'Failed' | 'In Progress'): string {
  switch (result) {
    case 'Passed':
      return '#16a34a';
    case 'Failed':
      return '#dc2626';
    default:
      return '#d97706';
  }
}

function getAttemptTypeLabel(type: string): string {
  switch (type) {
    case 'real_exam':
      return 'Real Exam';
    case 'quiz':
      return 'Quiz';
    default:
      return 'Practice Exam';
  }
}

export interface PdfGenerationResult {
  blob: Blob;
  filename: string;
}

export function generateAttemptReportPdf(report: DetailedAttemptReport): PdfGenerationResult {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const pageHeight = 287;
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const resultColor = getResultColor(report.result);

  // ── Header on first page ──────────────────────────────────────────────
  doc.setFillColor(BRAND_COLOR);
  doc.rect(0, 0, pageWidth, 20, 'F');
  doc.setTextColor('#ffffff');
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Ofijan', margin, 13);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Exam Performance Report', pageWidth - margin, 13, { align: 'right' });

  y += 10;

  // ── Exam Title ────────────────────────────────────────────────────────
  doc.setTextColor('#1e293b');
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  const title = report.exam_title || 'Exam Report';
  const titleLines = doc.splitTextToSize(title, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7 + 5;

  // ── Result badge ──────────────────────────────────────────────────────
  doc.setDrawColor(resultColor);
  doc.setFillColor(resultColor + '20');
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, y, 40, 12, 2, 2, 'FD');
  doc.setTextColor(resultColor);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(report.result, margin + 20, y + 9, { align: 'center' });
  y += 18;

  // ── Exam Information grid ──────────────────────────────────────────────
  doc.setTextColor('#64748b');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const infoRows: Array<[string, string]> = [
    ['Attempt Type', getAttemptTypeLabel(report.attempt_type)],
    ['Category', report.category || 'N/A'],
    ['Exam Code', String(report.exam_id || 'N/A')],
    ['Attempt #', String(report.attempt_id)],
    ['Status', report.status.charAt(0).toUpperCase() + report.status.slice(1)],
    ['Attempt Date', formatDate(report.attempt_date)],
    ['Start Time', formatDateTime(report.start_time)],
    ['End Time', formatDateTime(report.end_time)],
    ['Time Spent', formatDurationLong(report.actual_duration_seconds)],
    ['Time Allowed', `${report.allowed_duration_minutes} minutes`],
  ];

  if (report.department) {
    infoRows.splice(4, 0, ['Department', report.department]);
  }
  if (report.university) {
    infoRows.splice(4, 0, ['University', report.university]);
  }

  doc.setTextColor('#1e293b');
  const infoStartY = y;
  infoRows.forEach(([label, value], i) => {
    const rowY = infoStartY + Math.floor(i / 2) * 8;
    const col = i % 2 === 0 ? margin : margin + contentWidth / 2;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#64748b');
    doc.text(`${label}:`, col, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor('#1e293b');
    doc.text(String(value), col + 2, rowY);
  });

  y = infoStartY + Math.ceil(infoRows.length / 2) * 8 + 10;

  // ── Score Summary card ────────────────────────────────────────────────
  doc.setFillColor(BRAND_COLOR + '05');
  doc.rect(margin, y, contentWidth, 24, 'F');
  doc.setDrawColor(BRAND_COLOR);
  doc.setLineWidth(0.5);
  doc.rect(margin, y, contentWidth, 24, 'S');

  doc.setTextColor('#1e293b');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Score', margin + 6, y + 8);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(`${report.score} / ${report.max_score}`, margin + 6, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor('#64748b');
  doc.text('Percentage', margin + 40, y + 8);
  doc.setFontSize(18);
  doc.setTextColor('#1e293b');
  doc.text(`${report.percentage}%`, margin + 40, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor('#64748b');
  doc.text('Pass Mark', margin + 70, y + 8);
  doc.setFontSize(18);
  doc.setTextColor('#1e293b');
  doc.text(`${report.pass_mark}%`, margin + 70, y + 16);

  // Bar visualization
  const barWidth = contentWidth - 90;
  const barHeight = 6;
  const barX = margin + 90;
  const barY = y + 12;
  doc.setFillColor('#e2e8f0');
  doc.rect(barX, barY, barWidth, barHeight, 'F');
  const fillPct = Math.min(100, report.percentage);
  doc.setFillColor(BRAND_COLOR);
  doc.rect(barX, barY, (barWidth * fillPct) / 100, barHeight, 'F');

  y += 32;

  // ── Summary stats grid ────────────────────────────────────────────────
  const summaryItems: Array<[string, string, string]> = [
    ['Total Questions', String(report.summary.total_questions), '#93c5fd'],
    ['Answered', `${report.summary.correct + report.summary.incorrect} / ${report.summary.total_questions}`, '#86efac'],
    ['Correct', String(report.summary.correct), '#4ade80'],
    ['Incorrect', String(report.summary.incorrect), '#fca5a5'],
    ['Unanswered', String(report.summary.unanswered), '#fde68a'],
    ['Marks Lost', String(report.summary.marks_lost), '#fecaca'],
  ];

  doc.setFont('helvetica', 'normal');
  summaryItems.forEach((item, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cellX = margin + col * (contentWidth / 3);
    const cellY = y + row * 18;
    const cellW = contentWidth / 3 - 4;

    doc.setFillColor('#f8fafc');
    doc.setDrawColor('#e2e8f0');
    doc.setLineWidth(0.3);
    doc.roundedRect(cellX, cellY, cellW, 16, 1.5, 1.5, 'FD');

    doc.setTextColor('#64748b');
    doc.setFontSize(8);
    doc.text(item[0], cellX + 5, cellY + 5);

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#1e293b');
    doc.text(item[2] !== undefined ? item[2] : item[1], cellX + 5, cellY + 14);

    // Color dot
    const colorMap: Record<string, string> = {
      '#93c5fd': '#3b82f6', '#86efac': '#22c55e', '#4ade80': '#22c55e',
      '#fca5a5': '#ef4444', '#fde68a': '#f59e0b', '#fecaca': '#fca5a5',
    };
    doc.setFillColor(colorMap[item[2] || ''] || '#94a3b8');
  });

  y += 36;

  // ── Questions review header ────────────────────────────────────────────
  if (report.questions.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor('#1e293b');
    doc.text('Question-by-Question Review', margin, y);
    y += 8;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor('#64748b');
    doc.text(
      'Shows your selected answer, the correct answer, and explanations for each question.',
      margin,
      y
    );
    y += 8;
  }

  // ── Questions ──────────────────────────────────────────────────────────
  for (const q of report.questions) {
    // Check if we need a new page
    if (y > pageHeight - 50) {
      doc.addPage();
      doc.setFillColor(BRAND_COLOR);
      doc.rect(0, 0, pageWidth, 8, 'F');
      doc.setTextColor('#ffffff');
      doc.setFontSize(7);
      doc.text('Ofijan — Exam Performance Report (continued)', margin, 5);
      y = margin + 10;
    }

    // Question header
    const statusColors: Record<string, string> = {
      correct: '#16a34a',
      incorrect: '#dc2626',
      unanswered: '#d97706',
      answered: '#3b82f6',
    };
    const qColor = statusColors[q.status] || '#6b7280';

    doc.setDrawColor(qColor + '40');
    doc.setFillColor(qColor + '05');
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentWidth, 8, 1.5, 1.5, 'FD');
    doc.setTextColor('#64748b');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Question ${q.question_number}`, margin + 4, y + 5.5);
    doc.setTextColor(qColor);
    doc.setFont('helvetica', 'bold');
    doc.text(
      q.status.charAt(0).toUpperCase() + q.status.slice(1),
      margin + contentWidth - 4,
      y + 5.5,
      { align: 'right' }
    );
    y += 10;

    // Question text
    doc.setTextColor('#1e293b');
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const qLines = doc.splitTextToSize(q.question_text || '(No question text)', contentWidth);
    qLines.forEach((line: string) => {
      if (y > pageHeight - 15) {
        doc.addPage();
        doc.setFillColor(BRAND_COLOR);
        doc.rect(0, 0, pageWidth, 8, 'F');
        doc.setTextColor('#ffffff');
        doc.setFontSize(7);
        doc.text('Ofijan — Exam Performance Report (continued)', margin, 5);
        y = margin + 10;
      }
      doc.text(line, margin + 2, y);
      y += 5;
    });
    y += 2;

    // Options
    q.options.forEach((opt) => {
      if (y > pageHeight - 20) {
        doc.addPage();
        doc.setFillColor(BRAND_COLOR);
        doc.rect(0, 0, pageWidth, 8, 'F');
        doc.setTextColor('#ffffff');
        doc.setFontSize(7);
        doc.text('Ofijan — Exam Performance Report (continued)', margin, 5);
        y = margin + 10;
      }

      const optText = opt.text || '(No option text)';
      const isCorrect = opt.is_correct === true;
      const isSelected = opt.is_selected === true;

      let bulletColor = '#94a3b8';
      let prefix = '  ';
      if (isCorrect && isSelected) {
        bulletColor = '#16a34a';
        prefix = '✓ ';
      } else if (isCorrect) {
        bulletColor = '#16a34a';
        prefix = '✓ ';
      } else if (isSelected) {
        bulletColor = '#dc2626';
        prefix = '✗ ';
      }

      // Option background
      if (isSelected) {
        doc.setFillColor('#fee2e2');
        doc.rect(margin + 2, y - 3, contentWidth - 4, 7, 'F');
      } else if (isCorrect) {
        doc.setFillColor('#dcfce7');
        doc.rect(margin + 2, y - 3, contentWidth - 4, 7, 'F');
      }

      doc.setDrawColor(bulletColor);
      doc.setLineWidth(0.3);
      doc.setFillColor(bulletColor);
      doc.circle(margin + 5, y, 1.5, 'F');

      doc.setTextColor('#1e293b');
      doc.setFont('helvetica', isSelected ? 'bold' : 'normal');
      doc.setFontSize(9);
      const optLines = doc.splitTextToSize(`${prefix}${optText}`, contentWidth - 12);
      optLines.forEach((line: string) => {
        doc.text(line, margin + 9, y);
        y += 4.5;
      });
      y += 1;
    });

    // Selected answer summary
    if (q.selected_answer || q.selected_option_id != null) {
      doc.setTextColor('#64748b');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      const selectedText = q.selected_answer || `Option #${q.selected_option_id}`;
      doc.text(`Your answer: ${selectedText}`, margin + 2, y);
      y += 5;
    }

    // Correct answer
    if (q.correct_answer) {
      doc.setTextColor('#16a34a');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Correct answer: ${q.correct_answer}`, margin + 2, y);
      y += 5;
    }

    // Explanation
    if (q.explanation) {
      doc.setFillColor('#f0f9ff');
      doc.setDrawColor('#bae6fd');
      doc.setLineWidth(0.3);
      doc.roundedRect(margin + 2, y, contentWidth - 4, 4 + doc.splitTextToSize(q.explanation, contentWidth - 10).length * 4.2, 2, 2, 'FD');
      doc.setTextColor('#0284c7');
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.text('Explanation:', margin + 5, y + 4);
      doc.setTextColor('#0f172a');
      doc.setFont('helvetica', 'normal');
      const expLines = doc.splitTextToSize(q.explanation, contentWidth - 12);
      let expY = y + 8;
      expLines.forEach((line: string) => {
        doc.text(line, margin + 5, expY);
        expY += 4.2;
      });
      y = expY + 3;
    }

    // Metadata (topic/course)
    const metaParts: string[] = [];
    if (q.topic) metaParts.push(`Topic: ${q.topic}`);
    if (q.course) metaParts.push(`Course: ${q.course}`);
    if (metaParts.length > 0) {
      doc.setTextColor('#94a3b8');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'italic');
      doc.text(metaParts.join(' • '), margin + 2, y);
      y += 5;
    }

    y += 3;
  }

  // ── Footer: page numbers ──────────────────────────────────────────────
  const totalPages =
    typeof (doc as any).getNumberOfPages === 'function'
      ? (doc as any).getNumberOfPages()
      : typeof (doc.internal as any)?.getNumberOfPages === 'function'
      ? (doc.internal as any).getNumberOfPages()
      : ((doc.internal?.pages?.length ?? 2) - 1);
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setTextColor('#94a3b8');
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 8, { align: 'center' });
  }

  // ── Footer on first page ──────────────────────────────────────────────
  doc.setPage(1);
  doc.setTextColor('#94a3b8');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  const footerY = pageHeight - 5;
  doc.text('Generated by Ofijan • This is a computer-generated report.', margin, footerY);
  doc.text(formatDateTime(new Date().toISOString()), pageWidth - margin, footerY, { align: 'right' });

  const blob = doc.output('blob');
  const filename = generateAttemptPdfFilename(report);

  return { blob, filename };
}

export function downloadAttemptReportPdf(report: DetailedAttemptReport): void {
  if (typeof window === 'undefined') return;
  const { blob, filename } = generateAttemptReportPdf(report);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
