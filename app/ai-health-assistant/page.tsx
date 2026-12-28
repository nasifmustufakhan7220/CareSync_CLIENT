import type { Metadata } from "next"

import AiAssistantChat from "@/components/ai-assistant-chat"

export const metadata: Metadata = {
  title: "AI Health Assistant | CareSync",
  description:
    "Describe your symptoms and get general guidance, a suggested department and available CareSync specialists.",
}

export default function AiHealthAssistantPage() {
  return <AiAssistantChat />
}
