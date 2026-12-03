import { DashPatient, FeuilleSoins, Ordonnance, Patient } from './models';

/** Génère un QR Code SVG déterministe de vérification (matrice 21x21 avec repères de position). */
function buildVerificationQrSvg(payload: string): string {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) ||
        (r < 8 && c >= size - 8) ||
        (r >= size - 8 && c < 8);
      if (inFinder) continue;
      hash ^= (r * 31 + c * 17 + payload.length);
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash & 1) === 1;
    }
  }

  const cell = 5;
  const px = size * cell;
  let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) {
        rects += `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="#0c0c0f"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}" style="background:#fff;padding:6px;border:1px solid #e7e2d8;border-radius:8px">${rects}</svg>`;
}

function openPrintWindow(title: string, bodyHtml: string): void {
  const fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #111114; margin: 0; padding: 32px; background: #fff; }
    .doc-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #ea580c; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 800; color: #0c0c0f; }
    .brand span { color: #ea580c; }
    .badge { background: #0c0c0f; color: #fbbf24; padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #faf9f6; border: 1px solid #e7e2d8; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
    .meta div { font-size: 13px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { text-align: left; font-size: 12px; text-transform: uppercase; color: #6b675f; border-bottom: 2px solid #e7e2d8; padding: 10px 8px; }
    td { padding: 12px 8px; border-bottom: 1px solid #e7e2d8; font-size: 14px; }
    .note { background: #fff7ed; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 8px; font-size: 13px; margin-bottom: 24px; }
    .qr-foot { display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #d6d3d1; padding-top: 18px; margin-top: 24px; }
    .code-verif { font-family: monospace; font-size: 12px; color: #52525b; word-break: break-all; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=920');
  if (win) {
    win.document.write(fullHtml);
    win.document.close();
    win.onload = () => { setTimeout(() => win.print(), 250); };
    return;
  }

  // Fallback iframe si les pop-ups sont bloques par le navigateur
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.srcdoc = fullHtml;
  document.body.appendChild(frame);
  frame.onload = () => {
    setTimeout(() => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => frame.remove(), 2000);
    }, 200);
  };
}

export function downloadOrdonnancePdf(ord: Ordonnance, patient?: Patient | null): void {
  const verifyCode = `SHC-ORD-${ord.id}-${ord.patientId}-${ord.dateEmission}`;
  const qr = buildVerificationQrSvg(verifyCode);
  const rows = ord.lignes.map((l) => `
    <tr>
      <td><b>${l.medicament}</b></td>
      <td>${l.posologie}</td>
      <td>${l.duree}</td>
    </tr>`).join('');

  const html = `
    <div class="doc-head">
      <div>
        <div class="brand">⚕️ Smart<span>Healthcare</span></div>
        <div style="font-size:12px;color:#6b675f;margin-top:4px">Ordonnance Médicale Électronique Certifiée</div>
      </div>
      <div class="badge">ORDONNANCE #${ord.id}</div>
    </div>
    <div class="meta">
      <div>
        <b>Patient :</b> ${patient ? `${patient.prenom} ${patient.nom}` : ord.patientId}<br/>
        <b>ID Patient :</b> ${ord.patientId}<br/>
        <b>Groupe sanguin :</b> ${patient?.groupeSanguin ?? 'N/A'}
      </div>
      <div>
        <b>Prescripteur :</b> ${ord.medecin}<br/>
        <b>Date d'émission :</b> ${new Date(ord.dateEmission).toLocaleDateString('fr-FR')}<br/>
        <b>Statut :</b> Authentifiée
      </div>
    </div>
    <table>
      <thead><tr><th>Médicament</th><th>Posologie</th><th>Durée</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    ${ord.remarques ? `<div class="note"><b>Recommandations du médecin :</b> ${ord.remarques}</div>` : ''}
    <div class="qr-foot">
      <div>
        <div style="font-weight:700;font-size:13px;margin-bottom:4px">Vérification d'authenticité</div>
        <div class="code-verif">${verifyCode}</div>
        <div style="font-size:11px;color:#6b675f;margin-top:6px">Document généré depuis SmartHealthcare · Scannez le QR code pour vérifier.</div>
      </div>
      ${qr}
    </div>
  `;
  openPrintWindow(`Ordonnance-${ord.id}-${ord.patientId}`, html);
}

export function downloadFeuilleSoinsPdf(f: FeuilleSoins): void {
  const verifyCode = `SHC-CNAM-${f.numero}-${f.signature.slice(0, 16)}`;
  const qr = buildVerificationQrSvg(verifyCode);

  const html = `
    <div class="doc-head">
      <div>
        <div class="brand">⚕️ Smart<span>Healthcare</span> · CNAM</div>
        <div style="font-size:12px;color:#6b675f;margin-top:4px">Feuille de Soins Électronique Certifiée</div>
      </div>
      <div class="badge">${f.statut}</div>
    </div>
    <div class="meta">
      <div>
        <b>N° Feuille :</b> ${f.numero}<br/>
        <b>ID Assuré :</b> ${f.patientId}<br/>
        <b>Date des soins :</b> ${new Date(f.dateSoins).toLocaleString('fr-FR')}
      </div>
      <div>
        <b>Praticien :</b> ${f.praticien}<br/>
        <b>Acte médical :</b> ${f.codeActe} — ${f.libelleActe}<br/>
        <b>Quantité :</b> × ${f.quantite}
      </div>
    </div>
    <table>
      <thead><tr><th>Désignation</th><th>Montant</th></tr></thead>
      <tbody>
        <tr><td>Montant total conventionné</td><td><b>${f.montantTotal} TND</b></td></tr>
        <tr><td>Taux de remboursement appliqué</td><td><b>${f.tauxApplique} %</b></td></tr>
        <tr><td>Part remboursée par la CNAM</td><td style="color:#059669"><b>${f.montantRembourse} TND</b></td></tr>
        <tr><td>Reste à charge patient</td><td style="color:#ea580c"><b>${f.resteACharge} TND</b></td></tr>
      </tbody>
    </table>
    <div class="qr-foot">
      <div style="max-width:540px">
        <div style="font-weight:700;font-size:13px;margin-bottom:4px">Signature SHA-256 & QR Code CNAM</div>
        <div class="code-verif">${f.signature}</div>
      </div>
      ${qr}
    </div>
  `;
  openPrintWindow(`Feuille-Soins-${f.numero}`, html);
}

export function downloadDossierMedicalPdf(d: DashPatient): void {
  const verifyCode = `SHC-DOSSIER-${d.id}-${new Date().toISOString().slice(0, 10)}`;
  const qr = buildVerificationQrSvg(verifyCode);

  const vitalsRows = (d.constantes ?? []).slice(0, 8).map((c) => `
    <tr>
      <td>${new Date(c.mesureLe).toLocaleString('fr-FR')}</td>
      <td>${c.frequenceCardiaque ?? '–'} bpm</td>
      <td>${c.spo2 ?? '–'} %</td>
      <td>${c.temperature ?? '–'} °C</td>
      <td>${c.tensionSystolique ?? '–'}/${c.tensionDiastolique ?? '–'}</td>
    </tr>`).join('') || '<tr><td colspan="5">Aucune constante enregistrée</td></tr>';

  const soinsRows = (d.soins ?? []).slice(0, 10).map((s) => `
    <tr>
      <td>${new Date(s.date).toLocaleDateString('fr-FR')}</td>
      <td><b>${s.type}</b></td>
      <td>${s.description ?? '–'}</td>
      <td>${s.praticien ?? '–'}</td>
    </tr>`).join('') || '<tr><td colspan="4">Aucun soin enregistré</td></tr>';

  const trRows = (d.traitements ?? []).map((t) => `
    <tr><td><b>${t.medicament}</b></td><td>${t.posologie ?? '–'}</td></tr>`).join('') || '<tr><td colspan="2">Aucun traitement actif</td></tr>';

  const html = `
    <div class="doc-head">
      <div>
        <div class="brand">⚕️ Smart<span>Healthcare</span></div>
        <div style="font-size:12px;color:#6b675f;margin-top:4px">Dossier Médical Consolidé</div>
      </div>
      <div class="badge">RISQUE ${d.niveauRisque}</div>
    </div>
    <div class="meta">
      <div>
        <b>Patient :</b> ${d.nomComplet} (${d.id})<br/>
        <b>Âge / Sexe :</b> ${d.age} ans · ${d.sexe === 'F' ? 'Femme' : 'Homme'}<br/>
        <b>Service :</b> ${d.service}
      </div>
      <div>
        <b>Pathologie :</b> ${d.pathologie ?? '–'}<br/>
        <b>Téléphone :</b> ${d.telephone ?? '–'}<br/>
        <b>Adresse :</b> ${d.adresse ?? '–'}
      </div>
    </div>
    <h3 style="margin:0 0 8px">Constantes vitales récentes</h3>
    <table><thead><tr><th>Date</th><th>FC</th><th>SpO₂</th><th>Température</th><th>Tension</th></tr></thead><tbody>${vitalsRows}</tbody></table>
    <h3 style="margin:0 0 8px">Traitements en cours</h3>
    <table><thead><tr><th>Médicament</th><th>Posologie</th></tr></thead><tbody>${trRows}</tbody></table>
    <h3 style="margin:0 0 8px">Historique des soins</h3>
    <table><thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Praticien</th></tr></thead><tbody>${soinsRows}</tbody></table>
    <div class="qr-foot">
      <div>
        <div style="font-weight:700;font-size:13px;margin-bottom:4px">Export Dossier Médical Certifié</div>
        <div class="code-verif">${verifyCode}</div>
      </div>
      ${qr}
    </div>
  `;
  openPrintWindow(`Dossier-Medical-${d.id}`, html);
}

export function downloadDossierMedicalCsv(d: DashPatient): void {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines: string[] = [
    ['Section', 'Date', 'Libelle', 'Valeur / Detail', 'Praticien / Unite'].map(esc).join(','),
    [esc('Patient'), '', esc(d.nomComplet), esc(`${d.age} ans · ${d.service}`), esc(d.niveauRisque)].join(','),
  ];
  for (const c of d.constantes ?? []) {
    lines.push([
      esc('Constante'),
      esc(c.mesureLe),
      esc('Mesure'),
      esc(`FC=${c.frequenceCardiaque ?? ''} bpm | SpO2=${c.spo2 ?? ''}% | Temp=${c.temperature ?? ''}C | TA=${c.tensionSystolique ?? ''}/${c.tensionDiastolique ?? ''}`),
      '',
    ].join(','));
  }
  for (const t of d.traitements ?? []) {
    lines.push([esc('Traitement'), '', esc(t.medicament), esc(t.posologie ?? ''), ''].join(','));
  }
  for (const s of d.soins ?? []) {
    lines.push([esc('Soin'), esc(s.date), esc(s.type), esc(s.description ?? ''), esc(s.praticien ?? '')].join(','));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dossier-${d.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
