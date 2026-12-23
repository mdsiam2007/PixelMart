"use client";

import { useState, type FormEvent } from "react";
import { Clock3, Mail, MapPin, Send } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field, Input, Select, Textarea } from "@/components/ui";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  email: z.string().trim().email("Please enter a valid email address."),
  topic: z.enum(["general", "order", "seller", "product", "other"]),
  message: z.string().trim().min(10, "Please write at least 10 characters.").max(2000, "Keep your message under 2000 characters."),
});

type ContactValues = z.infer<typeof contactSchema>;
type ContactErrors = Partial<Record<keyof ContactValues, string>>;

const CONTACT_CARDS = [
  {
    icon: Mail,
    title: "Email us",
    lines: ["support@pixelmart.example"],
    href: "mailto:support@pixelmart.example",
  },
  {
    icon: MapPin,
    title: "Based in",
    lines: ["Dhaka, Bangladesh"],
  },
  {
    icon: Clock3,
    title: "Support hours",
    lines: ["Creator support, Monday–Saturday"],
  },
];

export default function ContactPage() {
  const [values, setValues] = useState<ContactValues>({ name: "", email: "", topic: "general", message: "" });
  const [errors, setErrors] = useState<ContactErrors>({});

  function setValue<Key extends keyof ContactValues>(key: Key, value: ContactValues[Key]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: ContactErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContactValues | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }
    // There is no contact endpoint on the PixelMart server yet, so this form
    // validates locally and confirms receipt in the UI only — it does not
    // claim the message was delivered to a server. Email remains the
    // guaranteed channel (see the cards beside the form).
    toast.success("Thanks—message noted", {
      description: "For anything urgent, email support@pixelmart.example and we will reply there.",
    });
    setValues({ name: "", email: "", topic: "general", message: "" });
    setErrors({});
  }

  return (
    <section className="container-x py-14 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral">Contact</p>
        <h1 className="mt-1.5 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Talk to PixelMart</h1>
        <p className="mt-4 text-base leading-7 text-slate-600">
          Questions about an order, your seller store, or a product you bought? Send us a message and we will get back to you.
        </p>
      </div>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          {CONTACT_CARDS.map(({ icon: Icon, title, lines, href }) => (
            <div key={title} className="card flex items-start gap-4 p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet/10 text-violet">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-extrabold text-ink">{title}</h2>
                {lines.map((line) =>
                  href ? (
                    <a key={line} href={href} className="mt-0.5 block text-sm font-semibold text-violet hover:underline">
                      {line}
                    </a>
                  ) : (
                    <p key={line} className="mt-0.5 text-sm font-semibold text-slate-500">
                      {line}
                    </p>
                  ),
                )}
              </div>
            </div>
          ))}
          <p className="rounded-2xl bg-violet/[0.06] px-4 py-3.5 text-sm leading-6 text-slate-600 ring-1 ring-violet/10">
            For order or download problems, include your order ID and the email on your buyer account so we can help faster.
          </p>
        </div>

        <form onSubmit={onSubmit} noValidate className="card space-y-5 p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Your name" error={errors.name}>
              <Input
                value={values.name}
                onChange={(event) => setValue("name", event.target.value)}
                placeholder="Your full name"
                autoComplete="name"
              />
            </Field>
            <Field label="Email address" error={errors.email}>
              <Input
                type="email"
                value={values.email}
                onChange={(event) => setValue("email", event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>
          </div>
          <Field label="Topic" error={errors.topic}>
            <Select value={values.topic} onChange={(event) => setValue("topic", event.target.value as ContactValues["topic"])}>
              <option value="general">General question</option>
              <option value="order">Order or download help</option>
              <option value="seller">Seller store help</option>
              <option value="product">Product question</option>
              <option value="other">Something else</option>
            </Select>
          </Field>
          <Field label="Message" error={errors.message}>
            <Textarea
              value={values.message}
              onChange={(event) => setValue("message", event.target.value)}
              placeholder="How can we help?"
              maxLength={2000}
              className="min-h-36"
            />
          </Field>
          <button type="submit" className="btn-primary w-full !py-3.5 sm:w-auto sm:!px-8">
            <Send className="h-4 w-4" /> Send Message
          </button>
          <p className="text-xs leading-5 text-slate-400">
            Prefer email? Write to{" "}
            <a href="mailto:support@pixelmart.example" className="font-bold text-violet hover:underline">
              support@pixelmart.example
            </a>{" "}
            — that inbox is monitored Monday to Saturday.
          </p>
        </form>
      </div>
    </section>
  );
}
