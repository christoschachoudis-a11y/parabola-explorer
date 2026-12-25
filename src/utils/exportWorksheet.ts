import { formatFraction } from '../math/fraction';
import { QuadraticSolution } from '../math/solver';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextSteps(solution: QuadraticSolution): void {
  const lines: string[] = [];
  lines.push('======================================================');
  lines.push('ΦΥΛΛΟ ΕΠΙΛΥΣΗΣ ΔΕΥΤΕΡΟΒΑΘΜΙΑΣ ΕΞΙΣΩΣΗΣ');
  lines.push('======================================================');
  lines.push(`Αρχική εξίσωση: ${solution.originalInput}`);
  lines.push(`Κανονική μορφή: ${solution.canonicalEquation}`);
  lines.push('');

  if (solution.status === 'quadratic') {
    lines.push('--- ΣΥΝΟΨΗ ΑΠΟΤΕΛΕΣΜΑΤΩΝ ---');
    lines.push(
      `Συντελεστές: a = ${formatFraction(solution.a)}, b = ${formatFraction(solution.b)}, c = ${formatFraction(solution.c)}`
    );
    lines.push(`Διακρίνουσα: Δ = ${formatFraction(solution.discriminant)}`);
    if (solution.roots.length === 0) {
      lines.push('Ρίζες: Καμία πραγματική ρίζα (Δ < 0)');
    } else {
      lines.push(
        `Ρίζες: ${solution.roots.map((r) => `${r.label} = ${r.exact}`).join(', ')}`
      );
    }
    if (solution.vertex) {
      lines.push(`Κορυφή: K(${solution.vertex.xText}, ${solution.vertex.yText})`);
    }
    if (solution.axisOfSymmetry) {
      lines.push(`Άξονας συμμετρίας: x = ${solution.axisOfSymmetry.xText}`);
    }
    lines.push(
      `Άνοιγμα παραβολής: ${solution.opensUpward ? 'Προς τα πάνω (∪)' : 'Προς τα κάτω (∩)'}`
    );
    lines.push('');
  }

  lines.push('--- ΑΝΑΛΥΤΙΚΑ ΒΗΜΑΤΑ ---');
  for (const step of solution.steps) {
    lines.push('');
    lines.push(`Βήμα ${step.stepNumber}: ${step.title}`);
    lines.push(`Συμβουλή: ${step.hint}`);
    for (const line of step.lines) {
      lines.push(`  • ${line.label ? `${line.label}: ` : ''}${line.math}`);
      if (line.note) {
        lines.push(`    (${line.note})`);
      }
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  triggerFileDownload(blob, 'epilysi-defterovathmias.txt');
}

export function downloadHtmlWorksheet(
  solution: QuadraticSolution,
  svgElement: SVGSVGElement | null
): void {
  const svgMarkup = svgElement ? new XMLSerializer().serializeToString(svgElement) : '';

  const rootsSummary =
    solution.roots.length === 0
      ? 'Καμία πραγματική ρίζα (Δ < 0)'
      : solution.roots
          .map((r) => `${r.label} = ${r.exact}${!r.isRational ? ` (≈ ${r.decimalText})` : ''}`)
          .join('  και  ');

  const stepsHtml = solution.steps
    .map(
      (step) => `
      <div class="step">
        <h3>Βήμα ${step.stepNumber}. ${escapeHtml(step.title)}</h3>
        <p class="hint">${escapeHtml(step.hint)}</p>
        <div class="lines">
          ${step.lines
            .map(
              (line) => `
            <div class="line">
              ${line.label ? `<div class="line-label">${escapeHtml(line.label)}</div>` : ''}
              <div class="line-math">${escapeHtml(line.math)}</div>
              ${line.note ? `<div class="line-note">${escapeHtml(line.note)}</div>` : ''}
            </div>`
            )
            .join('')}
        </div>
      </div>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="el">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Φύλλο Εργασίας — ${escapeHtml(solution.canonicalEquation || solution.originalInput)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #162032; max-width: 820px; margin: 28px auto; padding: 0 20px 40px; line-height: 1.55; }
    header { border-bottom: 2px solid #1D4ED8; padding-bottom: 14px; margin-bottom: 22px; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .eq { font-family: ui-monospace, monospace; font-size: 18px; color: #1D4ED8; font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 22px; }
    .kpi { border: 1px solid #CBD5E1; border-radius: 10px; padding: 12px 14px; background: #F8FAFC; }
    .kpi-label { font-size: 12px; color: #475569; }
    .kpi-value { font-family: ui-monospace, monospace; font-size: 16px; font-weight: 700; margin-top: 2px; }
    .graph-box { border: 1px solid #CBD5E1; border-radius: 12px; padding: 14px; margin-bottom: 24px; text-align: center; }
    .graph-box svg { max-width: 100%; height: auto; }
    .step { border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; margin-bottom: 14px; page-break-inside: avoid; }
    .step h3 { margin: 0 0 6px; font-size: 16px; color: #0F172A; }
    .hint { margin: 0 0 12px; font-size: 13px; color: #475569; }
    .line { padding: 8px 10px; background: #F8FAFC; border-radius: 8px; margin-bottom: 6px; }
    .line-label { font-size: 12px; color: #475569; }
    .line-math { font-family: ui-monospace, monospace; font-size: 15px; font-weight: 600; color: #0F172A; }
    .line-note { font-size: 12px; color: #334155; margin-top: 2px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <header>
    <h1>Φύλλο Εργασίας — Δευτεροβάθμια Εξίσωση</h1>
    <div class="eq">${escapeHtml(solution.originalInput)}</div>
    <div style="font-size: 13px; color: #475569; margin-top: 4px;">Κανονική μορφή: ${escapeHtml(solution.canonicalEquation)}</div>
  </header>
  ${
    solution.status === 'quadratic'
      ? `<div class="grid">
          <div class="kpi"><div class="kpi-label">Διακρίνουσα (Δ)</div><div class="kpi-value">Δ = ${escapeHtml(formatFraction(solution.discriminant))}</div></div>
          <div class="kpi"><div class="kpi-label">Ρίζες Εξίσωσης</div><div class="kpi-value">${escapeHtml(rootsSummary)}</div></div>
          <div class="kpi"><div class="kpi-label">Κορυφή Παραβολής (K)</div><div class="kpi-value">K(${escapeHtml(solution.vertex?.xText ?? '')}, ${escapeHtml(solution.vertex?.yText ?? '')})</div></div>
          <div class="kpi"><div class="kpi-label">Άξονας Συμμετρίας</div><div class="kpi-value">x = ${escapeHtml(solution.axisOfSymmetry?.xText ?? '')}</div></div>
        </div>`
      : ''
  }
  ${svgMarkup ? `<div class="graph-box">${svgMarkup}</div>` : ''}
  <section>${stepsHtml}</section>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerFileDownload(blob, 'fyllo-ergasias-paravoli.html');
}

export function downloadGraphSvg(svgElement: SVGSVGElement | null): void {
  if (!svgElement) return;
  const serialized = new XMLSerializer().serializeToString(svgElement);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  triggerFileDownload(blob, 'grafima-paravolis.svg');
}
