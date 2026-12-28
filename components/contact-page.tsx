"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { CircleCheck, MapPin, Phone, Siren } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { AuthTokenError } from "@/lib/api/auth-token"
import { sendSupportTicket, SupportTicketApiError } from "@/lib/api/support-tickets"
import { useSession } from "@/lib/auth-client"
import { HOTLINES, MAP_EMBED_URL, OFFICE_ADDRESS } from "@/lib/contact"
import {
  cardRevealVariants,
  fadeInVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  sectionRevealVariants,
} from "@/lib/motion"
import { cn } from "@/lib/utils"
import {
  MESSAGE_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  supportTicketSchema,
} from "@/lib/validation/support-ticket.schema"

const inputClassName =
  "mt-1 w-full rounded-xl border border-care-border bg-care-surface px-3 py-2.5 text-sm text-care-text outline-none transition-[border-color,box-shadow] placeholder:text-care-muted focus:border-care-primary focus:ring-2 focus:ring-care-primary/20 read-only:bg-care-background read-only:text-care-muted motion-reduce:transition-none"

// Contact page (D-014): hotlines, a support form for signed-in users and a map.
export default function ContactPage() {
  return (
    <main className="bg-care-background">
      <section className="border-b border-care-border bg-care-surface py-12 sm:py-16">
        <motion.div
          variants={sectionRevealVariants}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8"
        >
          <span className="inline-flex items-center rounded-full border border-care-border bg-care-secondary px-3 py-1 text-xs font-semibold text-care-primary">
            Contact
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-care-text sm:text-4xl">
            We are here to help
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">
            Call a hotline, or send us a message about a booking, a payment or your account.
          </p>
        </motion.div>
      </section>

      <section aria-label="Hotlines" className="py-10 sm:py-12">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:px-8">
          {HOTLINES.map((hotline, index) => (
            <motion.article
              key={hotline.title}
              variants={cardRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT_CARD}
              transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
              className={cn(
                "rounded-2xl border bg-care-surface p-6 shadow-sm",
                hotline.urgent ? "border-destructive/40" : "border-care-border",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-12 items-center justify-center rounded-2xl ring-1",
                  hotline.urgent
                    ? "bg-destructive/10 text-destructive ring-destructive/30"
                    : "bg-care-secondary text-care-primary ring-care-border",
                )}
              >
                {hotline.urgent ? (
                  <Siren className="size-6" aria-hidden="true" />
                ) : (
                  <Phone className="size-6" aria-hidden="true" />
                )}
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight text-care-text">{hotline.title}</h2>
              <a
                href={hotline.href}
                className="mt-1 inline-block rounded-md text-2xl font-semibold text-care-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary"
              >
                {hotline.value}
              </a>
              <p className="mt-2 text-sm leading-relaxed text-care-muted">{hotline.note}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="border-t border-care-border bg-care-surface py-12 sm:py-16">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
            <h2 className="text-2xl font-semibold tracking-tight text-care-text">Send a support message</h2>
            <p className="mt-2 text-sm leading-relaxed text-care-muted">
              Our team reads every message. This form is not for medical emergencies.
            </p>
            <div className="mt-6">
              <SupportForm />
            </div>
          </motion.div>

          <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
            <h2 className="text-2xl font-semibold tracking-tight text-care-text">Find us</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-care-muted">
              <MapPin className="size-4 shrink-0 text-care-primary" aria-hidden="true" />
              {OFFICE_ADDRESS}
            </p>
            <div className="mt-6 overflow-hidden rounded-2xl border border-care-border shadow-sm">
              <iframe
                title={`Map of ${OFFICE_ADDRESS}`}
                src={MAP_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-80 w-full border-0 lg:h-105"
              />
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  )
}

// Visitors see a sign-in prompt. Signed-in users see the form with their own
// name and email, which cannot be changed here: the server takes them from the account.
function SupportForm() {
  const { data: session, isPending } = useSession()
  const user = session?.user

  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [errors, setErrors] = useState<{ subject?: string; message?: string }>({})
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  if (isPending) {
    return <Notice title="Loading" message="Checking your signed-in account." />
  }
  if (!user) {
    return (
      <Notice title="Sign in to send a message" message="Support messages can be sent by signed-in users.">
        <Link href="/login" className={buttonVariants({ className: "mt-4" })}>
          Go to login
        </Link>
      </Notice>
    )
  }
  const sessionUserId = user.id

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = supportTicketSchema.safeParse({ subject, message })
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors
      setErrors({ subject: fieldErrors.subject?.[0], message: fieldErrors.message?.[0] })
      return
    }

    setErrors({})
    setSendError(null)
    setSending(true)
    try {
      await sendSupportTicket(sessionUserId, parsed.data)
      setSent(true)
      setSubject("")
      setMessage("")
    } catch (error) {
      const isKnown = error instanceof SupportTicketApiError || error instanceof AuthTokenError
      setSendError(isKnown ? error.message : "Could not send your message. Please try again.")
    } finally {
      setSending(false)
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? (
        <motion.div
          key="sent"
          role="status"
          variants={fadeInVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          className="rounded-2xl border border-care-border bg-care-background p-6 text-center"
        >
          <CircleCheck className="mx-auto size-10 text-care-primary" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-care-text">Message sent</h3>
          <p className="mt-1 text-sm text-care-muted">
            Thank you. Our support team has received your message.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => setSent(false)}>
            Send another message
          </Button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          onSubmit={handleSubmit}
          noValidate
          variants={fadeInVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-care-text">
              Name
              <input type="text" value={user.name} readOnly className={inputClassName} />
            </label>
            <label className="text-sm font-medium text-care-text">
              Email
              <input type="email" value={user.email} readOnly className={inputClassName} />
            </label>
          </div>

          <div>
            <label htmlFor="contact-subject" className="text-sm font-medium text-care-text">
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              value={subject}
              maxLength={SUBJECT_MAX_LENGTH}
              disabled={sending}
              onChange={(event) => setSubject(event.target.value)}
              aria-invalid={!!errors.subject}
              aria-describedby={errors.subject ? "contact-subject-error" : undefined}
              placeholder="e.g. Payment made but appointment not confirmed"
              className={inputClassName}
            />
            {errors.subject && (
              <p id="contact-subject-error" className="mt-1 text-sm text-destructive">
                {errors.subject}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="contact-message" className="text-sm font-medium text-care-text">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={6}
              value={message}
              maxLength={MESSAGE_MAX_LENGTH}
              disabled={sending}
              onChange={(event) => setMessage(event.target.value)}
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? "contact-message-error" : undefined}
              placeholder="Tell us what happened and how we can help."
              className={inputClassName}
            />
            <div className="mt-1 flex justify-between gap-3 text-xs text-care-muted">
              <span id="contact-message-error" className="text-sm text-destructive">
                {errors.message}
              </span>
              <span>
                {message.length}/{MESSAGE_MAX_LENGTH}
              </span>
            </div>
          </div>

          {sendError && (
            <p role="alert" className="text-sm text-destructive">
              {sendError}
            </p>
          )}

          <Button type="submit" size="lg" disabled={sending}>
            {sending ? "Sending…" : "Send message"}
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  )
}

function Notice({ title, message, children }: { title: string; message: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-care-border bg-care-background p-6 text-center">
      <h3 className="text-base font-semibold text-care-text">{title}</h3>
      <p className="mt-1 text-sm text-care-muted">{message}</p>
      {children}
    </div>
  )
}
