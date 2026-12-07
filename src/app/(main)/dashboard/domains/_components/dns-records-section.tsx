"use client";

import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";

import { copyToClipboard } from "@/lib/utils/clipboard";

type Challenge = {
  type: "TXT" | "A" | "CNAME";
  domain: string;
  // Absent on records stored before fully qualified names were saved
  fqdn?: string;
  value: string;
};

type DNSRecordsSectionProps = {
  verificationChallenges: Challenge[];
  // An active domain whose record points somewhere else, rather than a new one
  outdated?: boolean;
};

export function DNSRecordsSection({ verificationChallenges, outdated }: DNSRecordsSectionProps) {
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const isApexDomain = verificationChallenges.some(
    (challenge) => challenge.type === "CNAME" && challenge.domain === "@",
  );

  const handleCopy = async (value: string) => {
    await copyToClipboard(value);
    setCopiedValue(value);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedValue(null), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-100 dark:border-amber-800 bg-amber-50 dark:bg-amber-500/10 p-3">
        <p className="text-[12px] font-medium text-amber-700 dark:text-amber-400">
          {outdated ? "DNS needs updating" : "DNS configuration required"}
        </p>
        <p className="mt-0.5 text-[11px] text-amber-600 dark:text-amber-400">
          {outdated
            ? "Your DNS provider still points this domain at another host. Replace its record with the ones below and links start working again once the change propagates."
            : "The DNS records at your provider must match the following records to verify your domain."}
        </p>
      </div>

      <div className="space-y-3">
        <p className="text-[12px] font-medium text-neutral-700 dark:text-neutral-300">
          Set the following records on your DNS provider:
        </p>
        <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-border">
          <table className="min-w-full divide-y divide-neutral-100 dark:divide-border/50">
            <thead className="bg-neutral-50 dark:bg-accent/50">
              <tr>
                <th className="px-3 py-2 text-left text-[11px] font-medium text-neutral-400 dark:text-muted-foreground">
                  Type
                </th>
                <th className="px-3 py-2 text-left text-[11px] font-medium text-neutral-400 dark:text-muted-foreground">
                  Name
                </th>
                <th className="px-3 py-2 text-left text-[11px] font-medium text-neutral-400 dark:text-muted-foreground">
                  Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 bg-white dark:divide-border/50 dark:bg-card">
              {verificationChallenges.map((challenge, index) => (
                <tr key={index} className="hover:bg-neutral-50 dark:hover:bg-accent/50">
                  <td className="whitespace-nowrap px-3 py-2.5 align-top">
                    <span className="inline-flex items-center rounded-md border border-neutral-200 dark:border-border bg-neutral-50 dark:bg-accent/50 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                      {challenge.type}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <div className="flex items-start gap-1">
                      <code className="min-w-0 break-all rounded-md border border-neutral-200 dark:border-border bg-neutral-50 dark:bg-accent/50 px-2 py-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                        {challenge.domain}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(challenge.domain)}
                        aria-label={`Copy ${challenge.domain}`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-neutral-400 dark:text-muted-foreground transition-colors hover:bg-neutral-100 dark:hover:bg-accent hover:text-neutral-600 dark:hover:text-neutral-300"
                      >
                        {copiedValue === challenge.domain ? (
                          <IconCheck size={12} stroke={1.5} className="text-emerald-500" />
                        ) : (
                          <IconCopy size={12} stroke={1.5} />
                        )}
                      </button>
                    </div>
                    {challenge.fqdn && challenge.fqdn !== challenge.domain && (
                      <p className="mt-1 break-all text-[11px] text-neutral-400 dark:text-muted-foreground">
                        {challenge.fqdn}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <div className="flex items-start gap-1">
                      <code className="min-w-0 break-all rounded-md border border-neutral-200 dark:border-border bg-neutral-50 dark:bg-accent/50 px-2 py-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                        {challenge.value}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(challenge.value)}
                        aria-label={`Copy ${challenge.value}`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-neutral-400 dark:text-muted-foreground transition-colors hover:bg-neutral-100 dark:hover:bg-accent hover:text-neutral-600 dark:hover:text-neutral-300"
                      >
                        {copiedValue === challenge.value ? (
                          <IconCheck size={12} stroke={1.5} className="text-emerald-500" />
                        ) : (
                          <IconCopy size={12} stroke={1.5} />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isApexDomain && (
          <div className="rounded-lg border border-neutral-200 dark:border-border bg-neutral-50 dark:bg-accent/50 p-3">
            <p className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              Using an apex domain?
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-400 dark:text-muted-foreground">
              Apex domains need a DNS provider that supports ALIAS, ANAME, or flattened CNAME
              records — for example Cloudflare, Namecheap, Porkbun, or Route 53. Create the record
              above as an ALIAS or ANAME record pointing to the same value. Alternatively, use a
              subdomain like links.yourdomain.com.
            </p>
          </div>
        )}

        <div className="rounded-lg border border-neutral-200 dark:border-border bg-neutral-50 dark:bg-accent/50 p-3">
          <p className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
            DNS propagation may take time
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-400 dark:text-muted-foreground">
            After adding these DNS records, it may take up to 48 hours for changes to propagate. Use
            &quot;Check Now&quot; to verify your configuration.
          </p>
        </div>
      </div>
    </div>
  );
}
