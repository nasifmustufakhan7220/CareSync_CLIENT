import type { Prescription } from "@/lib/api/prescriptions";
import { downloadHtmlFile, escapeHtml, formatDateTime } from "@/lib/receipt";

export type PrescriptionContext = {
  patientName: string;
  appointmentDate: string;
};

// Builds a printable document. Every value is escaped because it was typed by a user.
export function buildPrescriptionHtml(prescription: Prescription, context: PrescriptionContext): string {
  const details: [string, string][] = [
    ["Doctor", prescription.doctorName || "-"],
    ["Registration number", prescription.registrationNumber || "-"],
    ["Patient", context.patientName || "-"],
    ["Appointment date", context.appointmentDate || "-"],
    ["Issued on", `${formatDateTime(prescription.issuedAt)} (Asia/Dhaka)`],
  ];
  const detailRows = details
    .map(([label, value]) => `<tr><th>${label}</th><td>${escapeHtml(value)}</td></tr>`)
    .join("");
  const medicineRows = prescription.medications
    .map(
      (item, index) =>
        `<tr><td>${index + 1}</td><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.dosage)}</td><td>${escapeHtml(item.frequency)}</td><td>${escapeHtml(item.duration)}</td><td>${escapeHtml(item.instructions || "-")}</td></tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CareSync prescription</title>
<style>
body { font-family: system-ui, sans-serif; color: #1f2937; max-width: 48rem; margin: 2rem auto; padding: 0 1rem; }
h2 { font-size: 1.1rem; margin-top: 2rem; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: .6rem .4rem; border-bottom: 1px solid #e5e7eb; overflow-wrap: anywhere; vertical-align: top; }
.details th { width: 35%; font-weight: 500; color: #4b5563; }
.notes { white-space: pre-wrap; line-height: 1.6; }
</style>
</head>
<body>
<h1>CareSync</h1>
<p>Digital prescription and consultation notes</p>
<table class="details">${detailRows}</table>
${
  medicineRows
    ? `<h2>Medicines</h2><table><thead><tr><th>#</th><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead><tbody>${medicineRows}</tbody></table>`
    : ""
}
${prescription.consultationNotes ? `<h2>Consultation notes</h2><p class="notes">${escapeHtml(prescription.consultationNotes)}</p>` : ""}
</body>
</html>`;
}

export function downloadPrescription(prescription: Prescription, context: PrescriptionContext): void {
  downloadHtmlFile(
    buildPrescriptionHtml(prescription, context),
    `caresync-prescription-${prescription.appointmentId}.html`,
  );
}
