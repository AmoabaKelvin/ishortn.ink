import { eq } from "drizzle-orm";

import { BIO_OG_SIZE, bioOgImageResponse } from "@/components/bio/og-image";
import {
  isBioOwnerServable,
  PUBLIC_BIO_OWNER_COLUMNS,
  servableBioPageWhere,
} from "@/server/api/routers/bio-page/utils";
import { db } from "@/server/db";
import { bioPage } from "@/server/db/schema";

export const runtime = "nodejs";
export const alt = "Bio page preview";
export const size = BIO_OG_SIZE;
export const contentType = "image/png";

type Props = { params: Promise<{ host: string }> };

export default async function Image({ params }: Props) {
  const { host } = await params;
  const domain = decodeURIComponent(host)
    .toLowerCase()
    .replace(/^www\./, "");
  const page = await db.query.bioPage
    .findFirst({
      where: servableBioPageWhere(eq(bioPage.customDomain, domain)),
      columns: {
        title: true,
        slug: true,
        description: true,
        avatarUrl: true,
        theme: true,
        socialImageUrl: true,
      },
      with: { user: { columns: PUBLIC_BIO_OWNER_COLUMNS } },
    })
    .catch(() => null);
  // Same rule as the page itself: a banned, restricted or deleted owner's card is the generic one.
  const servable = page && isBioOwnerServable(page.user) ? page : null;

  return bioOgImageResponse(servable, servable?.slug ?? "");
}
