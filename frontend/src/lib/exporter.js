import { BRIEF_SECTIONS, TBC_TEXT } from './analyzer.js';
export function buildExportFilename(ext, date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `BriefReady_Analysis_${year}-${month}-${day}.${ext}`;
}
export function triggerBrowserDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function sanitizePdfText(value) {
  return String(value ?? '').replace(/[•●]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[—–]/g, '-').replace(/→/g, '->').replace(/☑/g, '[x]').replace(/☐/g, '[ ]').replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}
export function buildExportData({
  analysis,
  brief,
  checklist,
  questions,
  sourceLabel
}) {
  if (!analysis || !brief) {
    throw new Error('No analysis data available to export.');
  }
  const totalChecklist = checklist.length;
  const completedChecklist = checklist.filter(item => item.checked).length;
  const completionPct = totalChecklist > 0 ? Math.round(completedChecklist / totalChecklist * 100) : 0;
  const confirmedFindings = analysis.findings.filter(f => f.status === 'confirmed');
  const unclearFindings = analysis.findings.filter(f => f.status === 'unclear');
  const missingFindings = analysis.findings.filter(f => f.status === 'missing');
  const briefSections = BRIEF_SECTIONS.map(sec => ({
    key: sec.key,
    label: sec.label,
    value: (brief[sec.key] ?? '').trim() || TBC_TEXT
  }));
  return {
    exportedAt: new Date().toLocaleString(),
    sourceLabel: sourceLabel || 'Pasted client request',
    originalText: analysis.originalText,
    counts: analysis.counts,
    confirmedFindings,
    unclearFindings,
    missingFindings,
    briefSections,
    checklist: {
      items: checklist,
      completed: completedChecklist,
      total: totalChecklist,
      pct: completionPct
    },
    questions
  };
}
export function generateTextExport(payload) {
  const data = buildExportData(payload);
  const lines = [];
  lines.push('====================================================================');
  lines.push('BRIEFREADY — COMPLETE CLIENT REQUEST ANALYSIS');
  lines.push('====================================================================');
  lines.push(`Exported: ${data.exportedAt}`);
  lines.push(`Source:   ${data.sourceLabel}`);
  lines.push('');
  lines.push('1. ANALYSIS SUMMARY');
  lines.push('--------------------------------------------------------------------');
  lines.push(`Summary:       ${data.counts.confirmed} Confirmed | ${data.counts.unclear} Unclear | ${data.counts.missing} Missing`);
  lines.push('');
  lines.push('Original Request:');
  lines.push(data.originalText);
  lines.push('');
  lines.push('2. REVIEW — CONFIRMED, UNCLEAR & MISSING FINDINGS');
  lines.push('--------------------------------------------------------------------');
  const appendFindingGroup = (title, items) => {
    lines.push(`${title} (${items.length}):`);
    if (items.length === 0) {
      lines.push('  - None');
    } else {
      for (const f of items) {
        lines.push(`  - [${f.status.toUpperCase()}] ${f.label} (${f.category})`);
        if (f.quote) {
          lines.push(`    Quote: "${f.quote}"`);
        }
        lines.push(`    Note:  ${f.note}`);
      }
    }
    lines.push('');
  };
  appendFindingGroup('Confirmed Facts', data.confirmedFindings);
  appendFindingGroup('Unclear / Ambiguous Terms', data.unclearFindings);
  appendFindingGroup('Missing Decisions', data.missingFindings);
  lines.push('3. REVIEW BRIEF (LATEST EDITED DRAFT)');
  lines.push('--------------------------------------------------------------------');
  for (const sec of data.briefSections) {
    lines.push(`${sec.label}:`);
    lines.push(sec.value);
    lines.push('');
  }
  lines.push('4. DELIVERABLES CHECKLIST');
  lines.push('--------------------------------------------------------------------');
  lines.push(`Progress: ${data.checklist.completed} of ${data.checklist.total} completed (${data.checklist.pct}%)`);
  if (data.checklist.items.length === 0) {
    lines.push('  - No checklist items.');
  } else {
    for (const item of data.checklist.items) {
      const box = item.checked ? '[x]' : '[ ]';
      const tbcSuffix = item.unresolved && !item.text.includes(TBC_TEXT) ? ` (${TBC_TEXT})` : '';
      lines.push(`  ${box} ${item.text}${tbcSuffix}`);
    }
  }
  lines.push('');
  lines.push('5. CLIENT QUESTIONS (PRIORITISED)');
  lines.push('--------------------------------------------------------------------');
  if (data.questions.length === 0) {
    lines.push('  No open questions remaining.');
  } else {
    data.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. [${q.priority} Priority] ${q.topic} (${q.reason})`);
      lines.push(`   ${q.text}`);
      lines.push('');
    });
  }
  lines.push('====================================================================');
  lines.push('Generated by BriefReady. Review and edit before sending to the client.');
  return new Blob([lines.join('\n')], {
    type: 'text/plain;charset=utf-8'
  });
}
export async function generateDocxExport(payload) {
  const {
    BorderStyle,
    Document,
    Footer,
    HeadingLevel,
    Packer,
    Paragraph,
    ShadingType,
    TextRun
  } = await import('docx');
  const data = buildExportData(payload);
  const sectionHeading = text => new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: {
      before: 320,
      after: 120
    },
    border: {
      bottom: {
        color: 'CBD5E1',
        space: 4,
        style: BorderStyle.SINGLE,
        size: 6
      }
    },
    children: [new TextRun({
      text,
      bold: true,
      size: 28,
      color: '4F46E5',
      font: 'Calibri'
    })]
  });
  const subHeading = (text, color = '0F172A') => new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: {
      before: 200,
      after: 80
    },
    children: [new TextRun({
      text,
      bold: true,
      size: 23,
      color,
      font: 'Calibri'
    })]
  });
  const bodyPara = (text, opts = {}) => new Paragraph({
    spacing: {
      after: opts.after ?? 90
    },
    children: [new TextRun({
      text,
      size: opts.size ?? 21,
      bold: Boolean(opts.bold),
      italics: Boolean(opts.italics),
      color: opts.color ?? '334155',
      font: 'Calibri'
    })]
  });
  const children = [new Paragraph({
    spacing: {
      after: 60
    },
    children: [new TextRun({
      text: 'BriefReady — Complete Project Analysis',
      bold: true,
      size: 36,
      color: '0F172A',
      font: 'Calibri'
    })]
  }), bodyPara(`Exported: ${data.exportedAt}   |   Source: ${data.sourceLabel}`, {
    size: 19,
    color: '64748B',
    after: 200
  }), sectionHeading('1. Analysis Summary'), new Paragraph({
    spacing: {
      before: 80,
      after: 140
    },
    shading: {
      type: ShadingType.CLEAR,
      color: 'auto',
      fill: 'EEF2FF'
    },
    children: [new TextRun({
      text: `Confirmed: ${data.counts.confirmed}   |   Unclear: ${data.counts.unclear}   |   Missing: ${data.counts.missing}`,
      size: 20,
      color: '334155',
      font: 'Calibri'
    })]
  }), subHeading('Original Client Request'), bodyPara(data.originalText, {
    italics: true,
    color: '1E293B',
    after: 160
  }), sectionHeading('2. Review — Findings Breakdown')];
  const addDocxFindings = (title, items, badgeColor) => {
    children.push(subHeading(`${title} (${items.length})`, badgeColor));
    if (items.length === 0) {
      children.push(bodyPara('None detected.', {
        italics: true,
        color: '64748B'
      }));
      return;
    }
    for (const f of items) {
      children.push(new Paragraph({
        bullet: {
          level: 0
        },
        spacing: {
          after: 40
        },
        children: [new TextRun({
          text: `[${f.status.toUpperCase()}] `,
          bold: true,
          size: 20,
          color: badgeColor,
          font: 'Calibri'
        }), new TextRun({
          text: `${f.label} `,
          bold: true,
          size: 20,
          color: '0F172A',
          font: 'Calibri'
        }), new TextRun({
          text: `(${f.category})`,
          size: 19,
          color: '64748B',
          font: 'Calibri'
        })]
      }));
      if (f.quote) {
        children.push(new Paragraph({
          indent: {
            left: 420
          },
          spacing: {
            after: 30
          },
          children: [new TextRun({
            text: `Quote: "${f.quote}"`,
            italics: true,
            size: 19,
            color: '334155',
            font: 'Calibri'
          })]
        }));
      }
      children.push(new Paragraph({
        indent: {
          left: 420
        },
        spacing: {
          after: 90
        },
        children: [new TextRun({
          text: f.note,
          size: 19,
          color: '475569',
          font: 'Calibri'
        })]
      }));
    }
  };
  addDocxFindings('Confirmed Information', data.confirmedFindings, '065F46');
  addDocxFindings('Unclear / Ambiguous Terms', data.unclearFindings, '92400E');
  addDocxFindings('Missing Information', data.missingFindings, '9F1239');
  children.push(sectionHeading('3. Review Brief (Latest Edited Draft)'));
  for (const sec of data.briefSections) {
    children.push(subHeading(sec.label));
    const secLines = sec.value.split('\n');
    for (const line of secLines) {
      const cleaned = line.replace(/^[•-]\s*/, '');
      const isBullet = /^[•-]\s+/.test(line);
      children.push(new Paragraph({
        ...(isBullet ? {
          bullet: {
            level: 0
          }
        } : {}),
        spacing: {
          after: 60
        },
        children: [new TextRun({
          text: isBullet ? cleaned : line,
          size: 20,
          bold: sec.value === TBC_TEXT,
          color: sec.value === TBC_TEXT ? '92400E' : '334155',
          font: 'Calibri'
        })]
      }));
    }
  }
  children.push(sectionHeading('4. Deliverables Checklist'));
  children.push(bodyPara(`Completion Progress: ${data.checklist.completed} of ${data.checklist.total} completed (${data.checklist.pct}%)`, {
    bold: true,
    color: '0F172A'
  }));
  if (data.checklist.items.length === 0) {
    children.push(bodyPara('No checklist items.', {
      italics: true,
      color: '64748B'
    }));
  } else {
    for (const item of data.checklist.items) {
      children.push(new Paragraph({
        bullet: {
          level: 0
        },
        spacing: {
          after: 60
        },
        children: [new TextRun({
          text: item.checked ? '[Done] ' : '[Pending] ',
          bold: true,
          size: 20,
          color: item.checked ? '065F46' : '64748B',
          font: 'Calibri'
        }), new TextRun({
          text: item.text,
          size: 20,
          color: item.checked ? '64748B' : '0F172A',
          strike: item.checked,
          font: 'Calibri'
        })]
      }));
    }
  }
  children.push(sectionHeading('5. Client Questions (Prioritised)'));
  if (data.questions.length === 0) {
    children.push(bodyPara('No open questions remaining.', {
      italics: true,
      color: '64748B'
    }));
  } else {
    data.questions.forEach((q, idx) => {
      const priorityColor = q.priority === 'High' ? '9F1239' : q.priority === 'Medium' ? '92400E' : '334155';
      children.push(new Paragraph({
        spacing: {
          before: 100,
          after: 40
        },
        children: [new TextRun({
          text: `${idx + 1}. `,
          bold: true,
          size: 21,
          color: '4F46E5',
          font: 'Calibri'
        }), new TextRun({
          text: `[${q.priority} Priority] `,
          bold: true,
          size: 20,
          color: priorityColor,
          font: 'Calibri'
        }), new TextRun({
          text: `${q.topic} (${q.reason})`,
          bold: true,
          size: 20,
          color: '0F172A',
          font: 'Calibri'
        })]
      }));
      children.push(new Paragraph({
        indent: {
          left: 320
        },
        spacing: {
          after: 100
        },
        children: [new TextRun({
          text: q.text,
          size: 20,
          color: '334155',
          font: 'Calibri'
        })]
      }));
    });
  }
  const doc = new Document({
    sections: [{
      footers: {
        default: new Footer({
          children: [new Paragraph({
            children: [new TextRun({
              text: 'Generated by BriefReady — Review and edit before sending to the client.',
              size: 17,
              color: '64748B',
              italics: true,
              font: 'Calibri'
            })]
          })]
        })
      },
      children
    }]
  });
  return Packer.toBlob(doc);
}
export async function generatePdfExport(payload) {
  const {
    jsPDF
  } = await import('jspdf');
  const data = buildExportData(payload);
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4'
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 18;
  let y = 18;
  const ensureSpace = (neededHeight = 10) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = 18;
    }
  };
  const writeWrapped = (rawText, {
    fontSize = 10,
    fontStyle = 'normal',
    color = [51, 65, 85],
    indent = 0,
    lineHeight = 5,
    after = 2
  } = {}) => {
    const text = sanitizePdfText(rawText);
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
    y += after;
  };
  const drawSectionHeading = title => {
    ensureSpace(14);
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(79, 70, 229);
    doc.text(sanitizePdfText(title), margin, y);
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };
  const drawSubHeading = (title, color = [15, 23, 42]) => {
    ensureSpace(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...color);
    doc.text(sanitizePdfText(title), margin, y);
    y += 5.5;
  };
  doc.setFillColor(79, 70, 229);
  doc.roundedRect(margin, y - 6, contentWidth, 18, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('BriefReady - Complete Project Analysis', margin + 5, y + 1.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(224, 231, 255);
  doc.text(sanitizePdfText(`Exported: ${data.exportedAt}  |  Source: ${data.sourceLabel}`), margin + 5, y + 7.5);
  y += 18;
  drawSectionHeading('1. Analysis Summary');
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(margin, y - 3.5, contentWidth, 14, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(sanitizePdfText(`Confirmed: ${data.counts.confirmed}   |   Unclear: ${data.counts.unclear}   |   Missing: ${data.counts.missing}`), margin + 4, y + 4.5);
  y += 11;
  drawSubHeading('Original Client Request');
  writeWrapped(data.originalText, {
    fontSize: 9.5,
    fontStyle: 'italic',
    color: [30, 41, 59],
    indent: 2,
    lineHeight: 4.8,
    after: 3
  });
  drawSectionHeading('2. Review - Confirmed, Unclear & Missing Findings');
  const drawFindingsGroup = (title, items, color) => {
    drawSubHeading(`${title} (${items.length})`, color);
    if (items.length === 0) {
      writeWrapped('None detected.', {
        fontSize: 9.5,
        fontStyle: 'italic',
        color: [100, 116, 139],
        indent: 3
      });
      return;
    }
    for (const f of items) {
      writeWrapped(`- [${f.status.toUpperCase()}] ${f.label} (${f.category})`, {
        fontSize: 9.8,
        fontStyle: 'bold',
        color: [15, 23, 42],
        indent: 2,
        lineHeight: 4.8,
        after: 0.5
      });
      if (f.quote) {
        writeWrapped(`Quote: "${f.quote}"`, {
          fontSize: 9.2,
          fontStyle: 'italic',
          color,
          indent: 6,
          lineHeight: 4.5,
          after: 0.5
        });
      }
      writeWrapped(f.note, {
        fontSize: 9.2,
        color: [71, 85, 105],
        indent: 6,
        lineHeight: 4.5,
        after: 2
      });
    }
  };
  drawFindingsGroup('Confirmed Information', data.confirmedFindings, [6, 95, 70]);
  drawFindingsGroup('Unclear / Ambiguous Terms', data.unclearFindings, [146, 64, 14]);
  drawFindingsGroup('Missing Decisions', data.missingFindings, [159, 18, 57]);
  drawSectionHeading('3. Review Brief (Latest Edited Draft)');
  for (const sec of data.briefSections) {
    drawSubHeading(sec.label);
    const isTbc = sec.value === TBC_TEXT;
    const secLines = sec.value.split('\n');
    for (const line of secLines) {
      writeWrapped(line, {
        fontSize: 9.8,
        fontStyle: isTbc ? 'bold' : 'normal',
        color: isTbc ? [146, 64, 14] : [51, 65, 85],
        indent: 2,
        lineHeight: 4.8,
        after: 1
      });
    }
    y += 1.5;
  }
  drawSectionHeading('4. Deliverables Checklist');
  writeWrapped(`Completion Progress: ${data.checklist.completed} of ${data.checklist.total} completed (${data.checklist.pct}%)`, {
    fontSize: 10,
    fontStyle: 'bold',
    color: [15, 23, 42],
    after: 2
  });
  if (data.checklist.items.length === 0) {
    writeWrapped('No checklist items.', {
      fontSize: 9.5,
      fontStyle: 'italic',
      color: [100, 116, 139]
    });
  } else {
    for (const item of data.checklist.items) {
      const box = item.checked ? '[x]' : '[ ]';
      writeWrapped(`${box} ${item.text}`, {
        fontSize: 9.8,
        color: item.checked ? [100, 116, 139] : [15, 23, 42],
        indent: 3,
        lineHeight: 4.8,
        after: 1.2
      });
    }
  }
  drawSectionHeading('5. Client Questions (Prioritised)');
  if (data.questions.length === 0) {
    writeWrapped('No open questions remaining.', {
      fontSize: 9.5,
      fontStyle: 'italic',
      color: [100, 116, 139]
    });
  } else {
    data.questions.forEach((q, idx) => {
      const pColor = q.priority === 'High' ? [159, 18, 57] : q.priority === 'Medium' ? [146, 64, 14] : [51, 65, 85];
      writeWrapped(`${idx + 1}. [${q.priority} Priority] ${q.topic} (${q.reason})`, {
        fontSize: 9.8,
        fontStyle: 'bold',
        color: pColor,
        indent: 2,
        lineHeight: 4.8,
        after: 0.6
      });
      writeWrapped(q.text, {
        fontSize: 9.6,
        color: [51, 65, 85],
        indent: 6,
        lineHeight: 4.8,
        after: 2.5
      });
    });
  }
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Generated by BriefReady - Review and edit before sending.', margin, pageHeight - 10);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 10, {
      align: 'right'
    });
  }
  return doc.output('blob');
}
