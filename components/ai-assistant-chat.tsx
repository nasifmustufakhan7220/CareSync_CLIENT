"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Bot, Send, ShieldAlert, Stethoscope, Trash2 } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import ConfirmDialog from "@/components/ui/confirm-dialog"
import {
  AiAssistantApiError,
  clearChatMessages,
  getChatMessages,
  MESSAGE_MAX_LENGTH,
  sendChatMessage,
  type ChatMessage,
} from "@/lib/api/ai-assistant"
import { AuthTokenError } from "@/lib/api/auth-token"
import { useSession } from "@/lib/auth-client"
import {
  fadeInVariants,
  fadeUpVariants,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
} from "@/lib/motion"
import { formatBdt } from "@/lib/receipt"
import { cn } from "@/lib/utils"

// Fixed wording from decision D-011. It is shown before any message is sent.
const DISCLAIMER =
  "AI responses are for general information only and do not replace professional medical advice. Seek emergency care for urgent symptoms."

const EXAMPLES = [
  "I have had a headache and mild fever for two days.",
  "My child has a skin rash that itches at night.",
  "Which doctor should I see for knee pain?",
]

function getErrorMessage(error: unknown, fallback: string): string {
  const isKnown = error instanceof AiAssistantApiError || error instanceof AuthTokenError
  return isKnown ? error.message : fallback
}

// The AI Health Assistant page. Visitors see the disclaimer and a sign-in prompt;
// only patients can chat. The server enforces the same rule.
export default function AiAssistantChat() {
  const { data: session, isPending } = useSession()
  const user = session?.user as { id: string; role?: string } | undefined

  return (
    <main className="bg-care-background">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <motion.div variants={fadeUpVariants} initial="hidden" animate="visible">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-care-text sm:text-3xl">
            <Bot className="size-7 shrink-0 text-care-primary" aria-hidden="true" />
            AI Health Assistant
          </h1>
          <p className="mt-2 text-sm leading-6 text-care-muted">
            Describe your symptoms or ask a health question. You get general guidance, a suggested
            department and specialists you can book on CareSync.
          </p>

          <p
            role="note"
            className="mt-5 flex gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-care-text"
          >
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
            {DISCLAIMER}
          </p>
        </motion.div>

        <div className="mt-6">
          {isPending ? (
            <Notice title="Loading" message="Checking your signed-in account." />
          ) : !user ? (
            <Notice title="Sign in to chat" message="The assistant is available to signed-in patients.">
              <Link href="/login" className={buttonVariants({ className: "mt-4" })}>
                Go to login
              </Link>
            </Notice>
          ) : user.role !== "PATIENT" ? (
            <Notice
              title="For patients only"
              message="The AI Health Assistant is available to patient accounts."
            />
          ) : (
            <Chat sessionUserId={user.id} />
          )}
        </div>
      </div>
    </main>
  )
}

function Notice({
  title,
  message,
  children,
}: {
  title: string
  message: string
  children?: React.ReactNode
}) {
  return (
    <motion.div
      variants={fadeInVariants}
      initial="hidden"
      animate="visible"
      className="rounded-2xl border border-care-border bg-care-surface p-6 text-center shadow-sm sm:p-8"
    >
      <h2 className="text-base font-semibold text-care-text">{title}</h2>
      <p className="mt-1 text-sm text-care-muted">{message}</p>
      {children}
    </motion.div>
  )
}

function Chat({ sessionUserId }: { sessionUserId: string }) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  const [draft, setDraft] = useState("")
  // The question that is waiting for an answer, shown right away.
  const [pendingText, setPendingText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)

  // Load the saved conversation once.
  useEffect(() => {
    getChatMessages(sessionUserId).then(setMessages, (failure: unknown) => {
      setMessages([])
      setError(getErrorMessage(failure, "Could not load your conversation. Please refresh the page."))
    })
  }, [sessionUserId])

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, pendingText])

  async function send(text: string) {
    const message = text.trim()
    if (!message || pendingText !== null) return
    setPendingText(message)
    setDraft("")
    setError(null)
    try {
      const saved = await sendChatMessage(sessionUserId, message)
      setMessages((current) => [...(current ?? []), ...saved])
    } catch (failure) {
      // Give the text back so the patient does not have to type it again.
      setDraft(message)
      setError(getErrorMessage(failure, "The message could not be sent. Please try again."))
    } finally {
      setPendingText(null)
    }
  }

  async function clearChat() {
    setClearing(true)
    try {
      await clearChatMessages(sessionUserId)
      setMessages([])
      setError(null)
    } catch (failure) {
      setError(getErrorMessage(failure, "Could not clear the conversation. Please try again."))
    } finally {
      setClearing(false)
      setConfirmClear(false)
    }
  }

  const isEmpty = messages !== null && messages.length === 0 && pendingText === null

  return (
    <section
      aria-label="Chat with the AI Health Assistant"
      className="rounded-2xl border border-care-border bg-care-surface shadow-sm"
    >
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-busy={pendingText !== null}
        tabIndex={0}
        className="h-[55vh] min-h-80 space-y-4 overflow-y-auto p-4 focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:outline-none sm:p-6"
      >
        {messages === null ? (
          <p className="text-sm text-care-muted">Loading your conversation…</p>
        ) : isEmpty ? (
          <div className="space-y-3">
            <p className="text-sm text-care-muted">
              Your conversation is saved to your account. Try one of these to start:
            </p>
            {EXAMPLES.map((example) => (
              <motion.button
                key={example}
                type="button"
                onClick={() => send(example)}
                whileHover={MOTION_INTERACTION_HOVER}
                whileTap={MOTION_INTERACTION_TAP}
                className="block w-full rounded-xl border border-care-border bg-care-secondary px-4 py-3 text-left text-sm text-care-text"
              >
                {example}
              </motion.button>
            ))}
          </div>
        ) : (
          messages.map((message) => <MessageBubble key={message.id} message={message} />)
        )}

        <AnimatePresence>
          {pendingText !== null && (
            <motion.div key="pending" variants={fadeInVariants} initial="hidden" animate="visible" exit="hidden" className="space-y-4">
              <Bubble role="user">{pendingText}</Bubble>
              <Bubble role="assistant">
                <span className="text-care-muted">The assistant is writing…</span>
              </Bubble>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          send(draft)
        }}
        className="border-t border-care-border p-4 sm:p-6"
      >
        <AnimatePresence>
          {error && (
            <motion.p
              role="alert"
              variants={fadeInVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="mb-3 text-sm text-destructive"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <label htmlFor="assistant-message" className="sr-only">
          Your message
        </label>
        <textarea
          id="assistant-message"
          rows={3}
          value={draft}
          maxLength={MESSAGE_MAX_LENGTH}
          disabled={messages === null}
          placeholder="Describe your symptoms or ask a health question…"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends; Shift+Enter starts a new line.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              send(draft)
            }
          }}
          className="w-full rounded-xl border border-care-border bg-care-background px-3 py-2 text-sm text-care-text focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:outline-none disabled:opacity-60"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-care-muted">
            {draft.length}/{MESSAGE_MAX_LENGTH}. Press Enter to send.
          </p>
          <div className="flex gap-2">
            <motion.button
              type="button"
              disabled={!messages?.length || pendingText !== null}
              onClick={() => setConfirmClear(true)}
              whileHover={MOTION_INTERACTION_HOVER}
              whileTap={MOTION_INTERACTION_TAP}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <Trash2 aria-hidden="true" />
              Clear chat
            </motion.button>
            <motion.button
              type="submit"
              disabled={!draft.trim() || pendingText !== null}
              whileHover={MOTION_INTERACTION_HOVER}
              whileTap={MOTION_INTERACTION_TAP}
              className={buttonVariants({ size: "lg" })}
            >
              <Send aria-hidden="true" />
              {pendingText !== null ? "Sending…" : "Send"}
            </motion.button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmClear}
        title="Clear this conversation?"
        description="All your messages with the assistant will be deleted. This cannot be undone."
        confirmLabel="Clear chat"
        destructive
        busy={clearing}
        onConfirm={clearChat}
        onClose={() => setConfirmClear(false)}
      />
    </section>
  )
}

function Bubble({ role, children }: { role: ChatMessage["role"]; children: React.ReactNode }) {
  const isUser = role === "user"
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] min-w-0 rounded-2xl px-4 py-3 text-sm leading-6 wrap-anywhere whitespace-pre-line",
          isUser ? "bg-care-primary text-care-on-primary" : "bg-care-secondary text-care-text"
        )}
      >
        <span className="sr-only">{isUser ? "You: " : "Assistant: "}</span>
        {children}
      </div>
    </div>
  )
}

// One saved message. An assistant answer can carry a department and real doctors.
function MessageBubble({ message }: { message: ChatMessage }) {
  return (
    <motion.div variants={fadeUpVariants} initial="hidden" animate="visible" className="space-y-3">
      <Bubble role={message.role}>{message.text}</Bubble>

      {message.department && (
        <div className="max-w-[85%] min-w-0 rounded-2xl border border-care-border bg-care-surface p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-care-text">
            <Stethoscope className="size-4 shrink-0 text-care-primary" aria-hidden="true" />
            Suggested department: {message.department}
          </p>

          {message.doctors.length > 0 && (
            <ul className="mt-3 space-y-2">
              {message.doctors.map((doctor) => (
                <li key={doctor.id}>
                  <Link
                    href={`/all-doctors/${doctor.id}`}
                    className="block rounded-xl border border-care-border px-3 py-2 transition-colors hover:border-care-primary focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:outline-none"
                  >
                    <span className="block text-sm font-medium text-care-text">{doctor.name}</span>
                    <span className="block text-xs text-care-muted">
                      {[
                        doctor.specialtyTitle,
                        doctor.clinicAffiliation,
                        doctor.consultationFeeBdt === null ? null : formatBdt(doctor.consultationFeeBdt),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link
            href={`/find-specialists?department=${encodeURIComponent(message.department)}`}
            className="mt-3 inline-block text-sm font-medium text-care-primary hover:underline"
          >
            See all {message.department} specialists
          </Link>
        </div>
      )}
    </motion.div>
  )
}
