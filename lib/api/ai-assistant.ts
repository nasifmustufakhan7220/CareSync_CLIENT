import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export const MESSAGE_MAX_LENGTH = 1000;

const messageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  text: z.string(),
  department: z.string().nullable(),
  doctors: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      specialtyTitle: z.string().nullable(),
      clinicAffiliation: z.string().nullable(),
      consultationFeeBdt: z.number().nullable(),
    }),
  ),
  createdAt: z.string(),
});

const messagesSchema = z.object({ messages: z.array(messageSchema) });

export type ChatMessage = z.infer<typeof messageSchema>;

export class AiAssistantApiError extends Error {}

const ERROR_MESSAGES: Record<number, string> = {
  401: "Your session has expired. Please sign in again.",
  403: "Only patients can use the AI Health Assistant.",
  422: "Please write a message of up to 1000 characters.",
  429: "You have sent many messages. Please wait a few minutes.",
  502: "The AI assistant could not answer right now. Please try again.",
  503: "The AI assistant is not available yet.",
};

// Every assistant request: adds the JWT and turns errors into friendly messages.
// No user ID is sent: the server finds the patient from the JWT.
async function request(sessionUserId: string, method: "GET" | "POST" | "DELETE", body?: object) {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(`${API_BASE_URL}/api/v1/ai-assistant/messages`, {
    method,
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new AiAssistantApiError(
      ERROR_MESSAGES[response.status] ?? "Something went wrong. Please try again.",
    );
  }
  return response.json();
}

// The patient's saved conversation, oldest first.
export async function getChatMessages(sessionUserId: string): Promise<ChatMessage[]> {
  return messagesSchema.parse(await request(sessionUserId, "GET")).messages;
}

// Sends one message and returns the saved question and the assistant's answer.
export async function sendChatMessage(sessionUserId: string, message: string): Promise<ChatMessage[]> {
  return messagesSchema.parse(await request(sessionUserId, "POST", { message })).messages;
}

export async function clearChatMessages(sessionUserId: string): Promise<void> {
  await request(sessionUserId, "DELETE");
}
