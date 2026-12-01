"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { SELECT_ROOM_EVENT } from "@/components/motion";
import {
  Badge,
  Button,
  FormField,
  Heading,
  Icon,
  Price,
  SelectInput,
  Text,
  TextArea,
  TextInput,
} from "@/components/ui";
import type { EnquiryType } from "@/lib/db/schema";
import { calculateNights } from "@/lib/enquiries/schema";
import { cn, formatNaira } from "@/lib/utils/format";

export interface EnquiryRoomOption {
  slug: string;
  name: string;
  ratePerNightNaira: number;
  capacityGuests: number;
}

export interface EnquiryFormProps {
  initialFormToken: string;
  rooms: EnquiryRoomOption[];
  initialRoomSlug?: string;
  defaultCheckIn: string;
  defaultCheckOut: string;
}

interface ConfirmationPayload {
  referenceCode: string;
  enquiryType: EnquiryType;
  guestName: string;
  roomName: string | null;
  nights: number | null;
  estimatedTotalNaira: number | null;
}

const ENQUIRY_MODES: Array<{
  type: EnquiryType;
  label: string;
  icon: "bed" | "utensils" | "users";
}> = [
    { type: "room", label: "Room Stay", icon: "bed" },
    { type: "dining", label: "Table Reservation", icon: "utensils" },
    { type: "event", label: "Private Event", icon: "users" },
  ];

export function EnquiryForm({
  initialFormToken,
  rooms,
  initialRoomSlug,
  defaultCheckIn,
  defaultCheckOut,
}: EnquiryFormProps) {
  const validInitialRoom =
    initialRoomSlug && rooms.some((r) => r.slug === initialRoomSlug)
      ? initialRoomSlug
      : (rooms[0]?.slug ?? "");

  const [formToken, setFormToken] = useState(initialFormToken);
  const [enquiryType, setEnquiryType] = useState<EnquiryType>("room");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [roomSlug, setRoomSlug] = useState(validInitialRoom);
  const [checkInDate, setCheckInDate] = useState(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultCheckOut);
  const [guestsCount, setGuestsCount] = useState("2");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot field

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState<ConfirmationPayload | null>(null);

  // Respond immediately when a guest clicks "Request Dates" on any room tier
  useEffect(() => {
    const handleSelectRoom = (event: Event) => {
      const detail = (event as CustomEvent<{ roomSlug?: string }>).detail;
      const requested = detail?.roomSlug;
      if (requested && rooms.some((r) => r.slug === requested)) {
        setRoomSlug(requested);
        setEnquiryType("room");
        setConfirmation(null);
        setFormError(null);
      }
    };

    window.addEventListener(SELECT_ROOM_EVENT, handleSelectRoom);
    return () => window.removeEventListener(SELECT_ROOM_EVENT, handleSelectRoom);
  }, [rooms]);

  const selectedRoom = useMemo(
    () => rooms.find((room) => room.slug === roomSlug) ?? null,
    [rooms, roomSlug],
  );

  const indicativeEstimate = useMemo(() => {
    if (enquiryType !== "room" || !selectedRoom || !checkInDate || !checkOutDate) {
      return null;
    }
    const nights = calculateNights(checkInDate, checkOutDate);
    if (nights < 1 || nights > 60) {
      return null;
    }
    return {
      nights,
      totalNaira: nights * selectedRoom.ratePerNightNaira,
    };
  }, [checkInDate, checkOutDate, enquiryType, selectedRoom]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formToken,
          website,
          enquiryType,
          guestName,
          guestEmail,
          guestPhone,
          roomSlug: enquiryType === "room" ? roomSlug : undefined,
          checkInDate: checkInDate || undefined,
          checkOutDate: enquiryType === "room" ? checkOutDate || undefined : undefined,
          guestsCount: Number(guestsCount),
          message,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
        referenceCode?: string;
        enquiryType?: EnquiryType;
        guestName?: string;
        roomName?: string | null;
        nights?: number | null;
        estimatedTotalNaira?: number | null;
        nextFormToken?: string;
      };

      if (!response.ok || !payload.ok) {
        setFormError(payload.error ?? "Unable to submit your enquiry. Please check your details.");
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        return;
      }

      if (payload.nextFormToken) {
        setFormToken(payload.nextFormToken);
      }

      setConfirmation({
        referenceCode: payload.referenceCode ?? "BSH-RECEIVED",
        enquiryType: payload.enquiryType ?? enquiryType,
        guestName: payload.guestName ?? guestName,
        roomName: payload.roomName ?? null,
        nights: payload.nights ?? null,
        estimatedTotalNaira: payload.estimatedTotalNaira ?? null,
      });
    } catch {
      setFormError(
        "Network interruption while sending your enquiry. Please try again or call our Egbu front desk.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)] md:p-[var(--space-6)]"
      >
        <Badge tone="sage">
          <Icon name="check" />
          <span>Enquiry Recorded</span>
        </Badge>

        <Heading as="h3" level="h2" className="mt-[var(--space-2)]">
          Thank you, {confirmation.guestName}.
        </Heading>

        <Text variant="body" tone="secondary" className="mt-[var(--space-2)]">
          Our reception desk in Egbu, Owerri North has received your request and will reach out
          shortly to confirm availability and final arrangements.
        </Text>

        <dl className="mt-[var(--space-4)] space-y-[var(--space-2)] border-y border-[var(--color-border-subtle)] py-[var(--space-3)]">
          <div className="flex items-baseline justify-between gap-[var(--space-2)]">
            <dt className="type-overline text-[var(--color-ink-secondary)]">Reference</dt>
            <dd className="tabular-price type-body font-medium text-[var(--color-ink-primary)]">
              {confirmation.referenceCode}
            </dd>
          </div>
          {confirmation.roomName ? (
            <div className="flex items-baseline justify-between gap-[var(--space-2)]">
              <dt className="type-overline text-[var(--color-ink-secondary)]">Room Selection</dt>
              <dd className="type-body text-[var(--color-ink-primary)]">{confirmation.roomName}</dd>
            </div>
          ) : null}
          {confirmation.nights && confirmation.estimatedTotalNaira ? (
            <div className="flex items-baseline justify-between gap-[var(--space-2)]">
              <dt className="type-overline text-[var(--color-ink-secondary)]">
                Indicative Estimate ({confirmation.nights}{" "}
                {confirmation.nights === 1 ? "night" : "nights"})
              </dt>
              <dd>
                <Price
                  amountNaira={confirmation.estimatedTotalNaira}
                  className="type-body text-[var(--color-ink-primary)]"
                />
              </dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-[var(--space-4)] flex flex-wrap items-center gap-[var(--space-2)]">
          <Button
            variant="secondary"
            onClick={() => {
              setConfirmation(null);
              setMessage("");
            }}
          >
            Submit Another Enquiry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)] md:p-[var(--space-6)]"
    >
      <div className="border-b border-[var(--color-border-subtle)] pb-[var(--space-3)]">
        <Text variant="overline" tone="accent">
          Direct Reservation &amp; Event Desk
        </Text>
        <Heading as="h3" level="h3" className="mt-[var(--space-0-5)]">
          Request Dates or Reserve a Table
        </Heading>
      </div>

      {/* Mode Selector Tabs (>= 44px touch targets) */}
      <div
        role="tablist"
        aria-label="Enquiry type"
        className="mt-[var(--space-3)] grid grid-cols-1 gap-[var(--space-1)] sm:grid-cols-3"
      >
        {ENQUIRY_MODES.map((mode) => {
          const active = enquiryType === mode.type;
          return (
            <button
              key={mode.type}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setEnquiryType(mode.type);
                setFieldErrors({});
                setFormError(null);
              }}
              className={cn(
                "type-small inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center justify-center gap-[var(--space-1)] rounded-[var(--radius-xs)] border px-[var(--space-2)] font-medium transition-colors duration-[var(--duration-fast)]",
                active
                  ? "border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] text-[var(--color-bg-paper)]"
                  : "border-[var(--color-border-strong)] bg-transparent text-[var(--color-ink-primary)] hover:border-[var(--color-ink-primary)]",
              )}
            >
              <Icon name={mode.icon} />
              <span>{mode.label}</span>
            </button>
          );
        })}
      </div>

      {formError ? (
        <div
          role="alert"
          className="mt-[var(--space-3)] flex items-start gap-[var(--space-1)] rounded-[var(--radius-xs)] border border-[var(--color-status-claret)] bg-[var(--color-status-claret-bg)] p-[var(--space-2)] text-[var(--color-status-claret)]"
        >
          <Icon name="alert" className="mt-[3px]" />
          <p className="type-small font-medium">{formError}</p>
        </div>
      ) : null}

      {/* Hidden honeypot field (never visible to real guests or screen readers) */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="enquiry-website">Leave this field empty</label>
        <input
          id="enquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="mt-[var(--space-4)] grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-2">
        <FormField
          id="enquiry-name"
          label="Full Name"
          required
          error={fieldErrors.guestName}
          className="sm:col-span-2"
        >
          <TextInput
            id="enquiry-name"
            name="guestName"
            type="text"
            autoComplete="name"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            hasError={Boolean(fieldErrors.guestName)}
            aria-describedby={fieldErrors.guestName ? "enquiry-name-error" : undefined}
            placeholder="e.g. Chinedu Okafor"
          />
        </FormField>

        <FormField id="enquiry-email" label="Email Address" required error={fieldErrors.guestEmail}>
          <TextInput
            id="enquiry-email"
            name="guestEmail"
            type="email"
            autoComplete="email"
            required
            value={guestEmail}
            onChange={(e) => setGuestEmail(e.target.value)}
            hasError={Boolean(fieldErrors.guestEmail)}
            aria-describedby={fieldErrors.guestEmail ? "enquiry-email-error" : undefined}
            placeholder="you@example.com"
          />
        </FormField>

        <FormField
          id="enquiry-phone"
          label="Phone / WhatsApp"
          required
          error={fieldErrors.guestPhone}
        >
          <TextInput
            id="enquiry-phone"
            name="guestPhone"
            type="tel"
            autoComplete="tel"
            required
            value={guestPhone}
            onChange={(e) => setGuestPhone(e.target.value)}
            hasError={Boolean(fieldErrors.guestPhone)}
            aria-describedby={fieldErrors.guestPhone ? "enquiry-phone-error" : undefined}
            placeholder="+234 803 000 0000"
          />
        </FormField>

        {enquiryType === "room" ? (
          <>
            <FormField
              id="enquiry-room"
              label="Preferred Room Tier"
              error={fieldErrors.roomSlug}
              className="sm:col-span-2"
            >
              <SelectInput
                id="enquiry-room"
                name="roomSlug"
                value={roomSlug}
                onChange={(e) => setRoomSlug(e.target.value)}
                hasError={Boolean(fieldErrors.roomSlug)}
              >
                {rooms.map((room) => (
                  <option key={room.slug} value={room.slug}>
                    {room.name.replace(" [PLACEHOLDER]", "")} —{" "}
                    {formatNaira(room.ratePerNightNaira)} / night
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <FormField
              id="enquiry-checkin"
              label="Check-In Date"
              required
              error={fieldErrors.checkInDate}
            >
              <TextInput
                id="enquiry-checkin"
                name="checkInDate"
                type="date"
                min={defaultCheckIn}
                required
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                hasError={Boolean(fieldErrors.checkInDate)}
                aria-describedby={fieldErrors.checkInDate ? "enquiry-checkin-error" : undefined}
              />
            </FormField>

            <FormField
              id="enquiry-checkout"
              label="Check-Out Date"
              required
              error={fieldErrors.checkOutDate}
            >
              <TextInput
                id="enquiry-checkout"
                name="checkOutDate"
                type="date"
                min={checkInDate || defaultCheckIn}
                required
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                hasError={Boolean(fieldErrors.checkOutDate)}
                aria-describedby={fieldErrors.checkOutDate ? "enquiry-checkout-error" : undefined}
              />
            </FormField>
          </>
        ) : (
          <FormField
            id="enquiry-date"
            label={enquiryType === "dining" ? "Preferred Dining Date" : "Preferred Event Date"}
            error={fieldErrors.checkInDate}
          >
            <TextInput
              id="enquiry-date"
              name="checkInDate"
              type="date"
              min={defaultCheckIn}
              value={checkInDate}
              onChange={(e) => setCheckInDate(e.target.value)}
              hasError={Boolean(fieldErrors.checkInDate)}
            />
          </FormField>
        )}

        <FormField
          id="enquiry-guests"
          label="Number of Guests"
          required
          error={fieldErrors.guestsCount}
          className={enquiryType === "room" ? "sm:col-span-2" : undefined}
        >
          <TextInput
            id="enquiry-guests"
            name="guestsCount"
            type="number"
            min={1}
            max={enquiryType === "room" ? 8 : enquiryType === "dining" ? 30 : 120}
            required
            value={guestsCount}
            onChange={(e) => setGuestsCount(e.target.value)}
            hasError={Boolean(fieldErrors.guestsCount)}
            aria-describedby={fieldErrors.guestsCount ? "enquiry-guests-error" : undefined}
          />
        </FormField>

        <FormField
          id="enquiry-message"
          label="Special Requests or Notes"
          hint="Airport pickup from Sam Mbakwe Airport, dietary notes, or arrival time."
          error={fieldErrors.message}
          className="sm:col-span-2"
        >
          <TextArea
            id="enquiry-message"
            name="message"
            rows={3}
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            hasError={Boolean(fieldErrors.message)}
            aria-describedby={
              fieldErrors.message ? "enquiry-message-error" : "enquiry-message-hint"
            }
          />
        </FormField>
      </div>

      {/* Live Indicative Tariff Preview (tabular lining numerals) */}
      {indicativeEstimate ? (
        <div className="mt-[var(--space-3)] flex flex-wrap items-baseline justify-between gap-[var(--space-2)] rounded-[var(--radius-xs)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-[var(--space-3)] py-[var(--space-2)]">
          <span className="type-small text-[var(--color-ink-secondary)]">
            Indicative estimate ({indicativeEstimate.nights}{" "}
            {indicativeEstimate.nights === 1 ? "night" : "nights"})
          </span>
          <Price
            amountNaira={indicativeEstimate.totalNaira}
            className="type-h4 text-[var(--color-ink-primary)]"
          />
        </div>
      ) : null}

      <div className="mt-[var(--space-4)] flex flex-col gap-[var(--space-2)] sm:flex-row sm:items-center sm:justify-between">
        <Button type="submit" variant="primary" disabled={submitting} className="w-full sm:w-auto">
          <span>{submitting ? "Sending Request…" : "Send Enquiry"}</span>
          <Icon name="arrow-right" />
        </Button>
        <Text variant="caption" tone="secondary">
          No card charged online. Reception confirms availability directly.
        </Text>
      </div>
    </form>
  );
}
