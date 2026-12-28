import type { Payment } from "@/lib/api/payments";

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dhaka",
});

export function formatDateTime(isoDate: string): string {
  return dateTimeFormat.format(new Date(isoDate));
}

export function formatBdt(amount: number): string {
  return `BDT ${amount.toLocaleString("en-US")}`;
}

// Names come from users, so they must never be read as HTML.
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

export function buildReceiptHtml(payment: Payment, patientName: string): string {
  const { appointment } = payment;
  const rows: [string, string][] = [
    ["Transaction ID", payment.transactionId],
    ["Patient", patientName],
    ["Doctor", appointment.doctorName || "-"],
    ["Appointment", `${appointment.date}, ${appointment.startTime} - ${appointment.endTime}`],
    ["Paid on", payment.paidAt ? `${formatDateTime(payment.paidAt)} (Asia/Dhaka)` : "-"],
    ["Payment method", payment.method ?? "-"],
    ["Payment status", payment.status],
    ["Total paid", formatBdt(payment.amountBdt)],
  ];
  const tableRows = rows
    .map(([label, value]) => `<tr><th>${label}</th><td>${escapeHtml(value)}</td></tr>`)
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CareSync receipt ${escapeHtml(payment.transactionId)}</title>
<style>
body { font-family: system-ui, sans-serif; color: #1f2937; max-width: 40rem; margin: 2rem auto; padding: 0 1rem; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: .65rem 0; border-bottom: 1px solid #e5e7eb; overflow-wrap: anywhere; }
th { width: 40%; font-weight: 500; color: #4b5563; }
</style>
</head>
<body>
<h1>CareSync</h1>
<p>Payment receipt</p>
<table>${tableRows}</table>
</body>
</html>`;
}

// Saves an HTML document as a file. Opened in a browser it can be printed or saved as PDF.
export function downloadHtmlFile(html: string, fileName: string): void {
  const file = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadReceipt(payment: Payment, patientName: string): void {
  downloadHtmlFile(
    buildReceiptHtml(payment, patientName),
    `caresync-receipt-${payment.transactionId}.html`,
  );
}
