"use client";

import { useStoreSettings } from "@/components/store-settings-provider";

/** Contact channels are displayed only from the live Google Sheet settings. */
export function ContactDetails() {
  const { whatsapp, supportPhone } = useStoreSettings();
  const wa = whatsapp.replace(/\D/g, "").slice(-10);

  return (
    <div className="grid gap-3 sm:grid-cols-2" data-testid="contact-details">
      {wa ? (
        <a
          href={`https://wa.me/91${wa}`}
          target="_blank"
          rel="noreferrer"
          className="flex flex-col gap-1 border border-[#ece1d3] bg-white p-4 transition hover:border-[#6f1d2b]"
        >
          <span className="text-[10px] tracking-[.14em] text-[#a3948a] uppercase">WhatsApp</span>
          <span className="text-[14px] font-medium break-words text-[#6f1d2b]">{whatsapp}</span>
        </a>
      ) : null}
      {supportPhone ? (
        <a
          href={`tel:${supportPhone.replace(/[^\d+]/g, "")}`}
          className="flex flex-col gap-1 border border-[#ece1d3] bg-white p-4 transition hover:border-[#6f1d2b]"
        >
          <span className="text-[10px] tracking-[.14em] text-[#a3948a] uppercase">Call</span>
          <span className="text-[14px] font-medium break-words">{supportPhone}</span>
        </a>
      ) : null}
      <p className="text-[12px] text-[#6f6259] sm:col-span-2">
        {wa || supportPhone
          ? "Customer care hours: Monday to Saturday, 10:00 AM – 8:00 PM IST"
          : "Contact channels will appear here when configured in the Store DB Settings sheet."}
      </p>
    </div>
  );
}

/** Compact contact links for support areas; never constructs an empty/invalid target. */
export function SupportChannels({ className = "" }: { className?: string }) {
  const { whatsapp, supportPhone } = useStoreSettings();
  const wa = whatsapp.replace(/\D/g, "").slice(-10);

  if (!wa && !supportPhone) return null;

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {wa ? (
        <a
          href={`https://wa.me/91${wa}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 bg-[#25D366] px-3 text-[10.5px] font-semibold tracking-[.1em] text-white uppercase"
        >
          WhatsApp {whatsapp}
        </a>
      ) : null}
      {supportPhone ? (
        <a
          href={`tel:${supportPhone.replace(/[^\d+]/g, "")}`}
          className="inline-flex h-9 items-center border border-[#6f1d2b] px-3 text-[10.5px] font-semibold tracking-[.1em] text-[#6f1d2b] uppercase"
        >
          Call {supportPhone}
        </a>
      ) : null}
    </div>
  );
}
