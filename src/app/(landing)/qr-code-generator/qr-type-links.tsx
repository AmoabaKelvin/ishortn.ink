import { Link } from "next-view-transitions";
import { Fragment } from "react";

const QR_TYPES = [
  { href: "/qr-code-generator", label: "Website link" },
  { href: "/qr-code-generator/logo", label: "With your logo" },
  { href: "/qr-code-generator/multiple-links", label: "Multiple links" },
  { href: "/qr-code-generator/vcard", label: "vCard contact" },
  { href: "/qr-code-generator/wifi", label: "Wi-Fi" },
  { href: "/google-review-qr-code", label: "Google reviews" },
  { href: "/qr-code-generator/bulk", label: "Bulk from CSV" },
  { href: "/whatsapp-link-generator", label: "WhatsApp" },
];

/** The row under each free QR generator linking to the other code types. */
export const QrTypeLinks = ({ current }: { current: string }) => (
  <nav
    aria-label="Other QR code types"
    className="mx-auto mt-4 max-w-4xl text-pretty text-center text-sm text-neutral-600"
  >
    Other QR codes:{" "}
    {QR_TYPES.filter((type) => type.href !== current).map((type, i) => (
      <Fragment key={type.href}>
        {i > 0 && <span aria-hidden="true"> &middot; </span>}
        <Link
          href={type.href}
          className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900"
        >
          {type.label}
        </Link>
      </Fragment>
    ))}
  </nav>
);
