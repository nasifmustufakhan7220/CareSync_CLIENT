import { notFound } from "next/navigation";

import { PaymentResult } from "@/components/payment-result";

const RESULTS = ["success", "fail", "cancel"];

// SSLCommerz returns the patient to /payment/success, /payment/fail or /payment/cancel.
// The address proves nothing, so PaymentResult asks the server for the real status.
export default async function PaymentResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ result: string }>;
  searchParams: Promise<{ transaction?: string | string[] }>;
}) {
  const { result } = await params;
  if (!RESULTS.includes(result)) notFound();

  const { transaction } = await searchParams;
  return <PaymentResult transactionId={typeof transaction === "string" ? transaction : null} />;
}
