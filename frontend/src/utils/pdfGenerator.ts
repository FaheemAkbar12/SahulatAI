import { jsPDF } from 'jspdf';
import { CaseRecord } from '../types/sahulat';

export function downloadJourneyPacketPdf(record: CaseRecord): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;

  const drawHeader = (pageTitle: string, pageNum: number) => {
    doc.setFillColor(6, 78, 59); // Deep Emerald
    doc.rect(0, 0, pageWidth, 64, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('SahulatAI | SahulatGov — 3-Page Civic Journey Packet', margin, 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Case ID: ${record.case_id}  |  ${pageTitle}  |  Page ${pageNum} of 3`, margin, 48);
    doc.setTextColor(15, 23, 42);
  };

  // === PAGE 1: Pre-Visit Checklist & Readiness Score ===
  drawHeader('Pre-Visit Readiness & Checklist', 1);
  let y = 92;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`Service: ${record.service_title}`, margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Citizen: ${record.citizen_name}   |   Taluka: ${record.taluka}, ${record.district}`, margin, y);
  y += 24;

  const p1 = record.packet.page1_checklist;
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(margin, y, maxWidth, 44, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(6, 95, 70);
  doc.text(
    `Readiness Score: ${p1.readiness_score}%  (${p1.status_label})   |   Official Fee: PKR ${p1.official_fee_total_pkr}`,
    margin + 12,
    y + 27
  );
  doc.setTextColor(15, 23, 42);
  y += 64;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Document Checklist (Original vs. Photocopy):', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  for (const item of p1.items || []) {
    const tag = item.status === 'verified' ? '[VERIFIED]' : item.status === 'warning' ? '[WARNING]' : '[MISSING]';
    const line = `${tag} ${item.name} — ${item.note}`;
    const wrapped = doc.splitTextToSize(line, maxWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 14 + 4;
  }

  if (p1.warnings && p1.warnings.length > 0) {
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 83, 9);
    doc.text('Critical Warnings (Prevent Rejection):', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    for (const w of p1.warnings) {
      const wrapped = doc.splitTextToSize(`• ${w}`, maxWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 14 + 4;
    }
    doc.setTextColor(15, 23, 42);
  }

  // === PAGE 2: Auto-filled Formal Application / Complaint / RTI Letter ===
  doc.addPage();
  drawHeader('Formal Application / RTI Letter', 2);
  y = 95;

  const p2 = record.packet.page2_letter;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(doc.splitTextToSize(p2.title, maxWidth), margin, y);
  y += 28;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('To:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(p2.recipient, maxWidth - 30), margin + 26, y);
  y += 24;

  doc.setFont('helvetica', 'bold');
  doc.text('Subject:', margin, y);
  doc.setFont('helvetica', 'normal');
  const subjLines = doc.splitTextToSize(p2.subject, maxWidth - 55);
  doc.text(subjLines, margin + 52, y);
  y += subjLines.length * 15 + 16;

  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  doc.setFontSize(11);
  const bodyLines = doc.splitTextToSize(p2.body, maxWidth);
  doc.text(bodyLines, margin, y);

  // === PAGE 3: Exact Office Routing & WhatsApp Summary ===
  doc.addPage();
  drawHeader('Office Routing & Offline Summary', 3);
  y = 95;

  const p3 = record.packet.page3_routing;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Exact Office Routing Guide', margin, y);
  y += 22;

  const routingRows = [
    ['Target Office:', p3.office_name],
    ['Address:', p3.address],
    ['Office Timings:', p3.timings],
    ['District HQ Visit Needed:', p3.hq_visit_needed ? 'Yes (Complete local verification first)' : 'No — Handled Locally at Taluka'],
    ['Routing Notes:', p3.notes || 'Carry original documents and printed Page 1 & Page 2.'],
  ];

  doc.setFontSize(11);
  for (const [label, val] of routingRows) {
    doc.setFont('helvetica', 'bold');
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    const wrapped = doc.splitTextToSize(val, maxWidth - 150);
    doc.text(wrapped, margin + 150, y);
    y += Math.max(20, wrapped.length * 15 + 6);
  }

  y += 18;
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(margin, y, maxWidth, 130, 8, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(29, 78, 216);
  doc.text('Offline WhatsApp Summary Card (Shareable):', margin + 14, y + 24);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(doc.splitTextToSize(p3.whatsapp_summary, maxWidth - 28), margin + 14, y + 46);

  doc.save(`${record.case_id}-SahulatAI-Journey-Packet.pdf`);
}
