import { IconShieldCheckFilled } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import "@/styles/site-content.css";

import { Footer } from "../_components/footer";
import { Header } from "../_components/header";
import { Eyebrow, h1Class, leadClass, Section } from "../_components/site-primitives";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Learn how iShortn collects, uses, and protects your personal information.",
  openGraph: {
    title: "Privacy Policy - iShortn",
    description: "Learn how iShortn collects, uses, and protects your personal information.",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <main>
      <Header />

      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconShieldCheckFilled aria-hidden="true" />}>Legal</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Privacy policy</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            How iShortn collects, uses, and protects your personal information.
          </p>
          <p className="mt-6 font-mono text-sm text-neutral-600">Last updated: December 12, 2026</p>
        </div>
      </Section>

      <Section className="py-16 sm:py-20">
        <article className="site-prose mx-auto">
          <p>
            At iShortn, we take your privacy seriously. This Privacy Policy explains how we collect,
            use, disclose, and safeguard your information when you use our URL shortening service at
            ishortn.ink. Please read this policy carefully. By using iShortn, you agree to the
            collection and use of information in accordance with this policy.
          </p>

          <h2>1. Information We Collect</h2>

          <p>We collect information in the following ways when you use our service:</p>

          <h3>Account Information</h3>
          <ul>
            <li>
              Name, email address, and profile information provided through your authentication
              provider when you create an account.
            </li>
            <li>Account preferences, settings, and subscription details.</li>
          </ul>

          <h3>Usage Data</h3>
          <ul>
            <li>Links you create, including original URLs and shortened URLs.</li>
            <li>QR codes you generate through the platform.</li>
            <li>
              Interaction data such as features used, pages visited, and actions taken within the
              service.
            </li>
          </ul>

          <h3>Analytics Data from Shortened Links</h3>
          <ul>
            <li>
              When someone clicks a shortened link, we record: browser, operating system, device
              type and model, referring website, approximate location (country and city), and the
              time of the click.
            </li>
            <li>
              We never store the raw IP address. To count unique visitors, we store an HMAC-SHA256
              hash of the IP address keyed with a secret held on our servers. The hash is used only
              for unique-visitor counts.
            </li>
            <li>
              The browser&apos;s user agent string is parsed into the browser, operating system and
              device fields above and to filter out automated traffic, then discarded; it is not
              stored.
            </li>
            <li>Short-link redirects set no cookies and load no third-party scripts.</li>
            <li>
              This analytics data is collected to provide link creators with insights about their
              audience and link performance.
            </li>
          </ul>

          <h3>Technical Information</h3>
          <ul>
            <li>
              Browser type, IP address, device information, and operating system when you access our
              website or dashboard.
            </li>
            <li>Log data such as access times, pages viewed, and referring URLs.</li>
          </ul>

          <h2>2. How We Use Your Information</h2>

          <p>We use the information we collect to:</p>
          <ul>
            <li>Provide, maintain, and improve the iShortn service.</li>
            <li>Create and manage your account and process your requests.</li>
            <li>Generate click analytics and performance reports for your shortened links.</li>
            <li>Detect and prevent abuse, spam, phishing, and malicious use of our service.</li>
            <li>
              Send you service-related communications, such as account notifications and updates.
            </li>
            <li>
              Enforce our Terms of Service and ensure compliance with our acceptable use policies.
            </li>
            <li>Analyze usage trends to improve the user experience and develop new features.</li>
          </ul>

          <h2>3. Data Sharing and Disclosure</h2>

          <p>
            We do not sell, rent, or trade your personal information to third parties. We may share
            your information in the following limited circumstances:
          </p>
          <ul>
            <li>
              <strong>Service providers:</strong> We use the third-party services below to operate
              our platform. Each receives only the information it needs to perform its function and
              is obligated to protect it.
              <ul>
                <li>
                  <strong>Clerk</strong> (authentication and account management): your name, email
                  address, sign-in details and profile information.
                </li>
                <li>
                  <strong>OpenAI</strong> (alias suggestions and automated abuse screening):
                  destination URLs and public metadata of the destination page (title, description,
                  keywords and visible page signals such as page text, image descriptions and form
                  fields). Alias suggestions are generated only when you ask for them; abuse
                  screening checks links for phishing. OpenAI does not receive your account
                  information.
                </li>
                <li>
                  <strong>Lemon Squeezy and Paddle</strong> (payments and subscriptions): your
                  billing details and subscription status. Whichever of the two processes your
                  purchase is the merchant of record and handles card data; we never see or store
                  your full card number.
                </li>
                <li>
                  <strong>Resend</strong> (email delivery): your email address and the content of
                  the transactional and product emails we send you.
                </li>
                <li>
                  <strong>PostHog</strong> (product analytics): pages visited and actions taken on
                  our website and dashboard, linked to your account ID when you are signed in.
                </li>
                <li>
                  <strong>Microsoft Clarity</strong> (session replay and heatmaps in the dashboard):
                  how you scroll, click and move through the signed-in app. Clarity does not run on
                  short-link redirects.
                </li>
                <li>
                  <strong>Google Safe Browsing and Web Risk</strong> (link safety checks):
                  destination URLs of shortened links, and URLs entered in our URL expander, checked
                  against Google&apos;s lists of phishing and malware sites when a link is created
                  and periodically afterwards. Google does not receive your account information or
                  visitor data.
                </li>
                <li>
                  <strong>Cloudflare</strong> (hosting, content delivery and TLS for custom
                  domains): the network traffic of every request to iShortn, including requests to
                  shortened links, the custom domains you connect, and files you upload (stored on
                  Cloudflare R2).
                </li>
                <li>
                  <strong>Discord</strong> (internal team notifications): your name, email address
                  and the content you submit to us, such as feedback, abuse reports, cancellation
                  reasons and onboarding survey answers.
                </li>
              </ul>
            </li>
            <li>
              <strong>Legal requirements:</strong> We may disclose your information if required to
              do so by law, court order, or governmental request, or if we believe disclosure is
              necessary to protect our rights, your safety, or the safety of others.
            </li>
            <li>
              <strong>Business transfers:</strong> In the event of a merger, acquisition, or sale of
              assets, your information may be transferred as part of that transaction.
            </li>
          </ul>

          <p>
            Link analytics data (click counts, geographic distribution, device breakdowns) is
            visible to the user who created the shortened link. This data is pseudonymous: it does
            not include names, email addresses or raw IP addresses of the people who clicked, and
            visitors are counted as unique by a keyed hash rather than by their IP address.
          </p>

          <h2>4. Cookies</h2>

          <p>
            iShortn uses cookies and similar technologies to maintain your session, remember your
            preferences, and provide a secure experience. We use:
          </p>
          <ul>
            <li>
              <strong>Essential cookies:</strong> Required for authentication, security, and basic
              functionality of the service.
            </li>
            <li>
              <strong>Analytics cookies:</strong> Used to understand how visitors interact with our
              website so we can improve the experience.
            </li>
            <li>
              <strong>Campaign attribution cookie:</strong> A first-party cookie stores the campaign
              parameters, referring site and landing page of the visit that brought you to iShortn,
              used to measure which campaigns lead to signups, kept up to 90 days or until you sign
              up.
            </li>
          </ul>
          <p>
            You can control cookie settings through your browser preferences. Disabling essential
            cookies may affect the functionality of the service.
          </p>

          <h2>5. Data Retention</h2>

          <p>
            We retain your account information for as long as your account is active. If you delete
            your account, we will remove your personal information and link data within 30 days,
            except where we are required to retain it for legal or compliance purposes.
          </p>
          <p>
            Raw click and bio-page view records are kept according to the plan of the workspace that
            owns the link or page:
          </p>
          <ul>
            <li>
              <strong>Free:</strong> 30 days.
            </li>
            <li>
              <strong>Pro:</strong> 365 days.
            </li>
            <li>
              <strong>Ultra:</strong> kept with no time limit.
            </li>
          </ul>
          <p>
            Before raw records are removed, they are rolled up into daily totals (clicks and unique
            visitors per link or page per day). These daily totals contain no per-visitor data and
            are kept on every plan.
          </p>

          <h2>6. Data Security</h2>

          <p>
            We implement industry-standard security measures to protect your information, including
            encryption in transit (TLS/SSL), secure data storage, and access controls. However, no
            method of transmission over the internet or electronic storage is completely secure, and
            we cannot guarantee absolute security.
          </p>

          <h2>7. Your Rights</h2>

          <p>
            Depending on your jurisdiction, you may have the following rights regarding your
            personal information:
          </p>
          <ul>
            <li>
              <strong>Access:</strong> Request a copy of the personal information we hold about you.
            </li>
            <li>
              <strong>Correction:</strong> Request that we correct any inaccurate or incomplete
              information.
            </li>
            <li>
              <strong>Deletion:</strong> Request that we delete your personal information and
              account data.
            </li>
            <li>
              <strong>Data portability:</strong> Request a copy of your data in a structured,
              machine-readable format.
            </li>
            <li>
              <strong>Objection:</strong> Object to the processing of your personal information in
              certain circumstances.
            </li>
          </ul>
          <p>
            To exercise any of these rights, please contact us at{" "}
            <a href="mailto:support@ishortn.ink">support@ishortn.ink</a>.
          </p>

          <h2>8. Children&apos;s Privacy</h2>

          <p>
            iShortn is not intended for use by children under the age of 13. We do not knowingly
            collect personal information from children. If we become aware that we have collected
            information from a child under 13, we will take steps to delete that information
            promptly.
          </p>

          <h2>9. Changes to This Policy</h2>

          <p>
            We may update this Privacy Policy from time to time. When we make changes, we will
            update the &quot;Last updated&quot; date at the top of this page. We encourage you to
            review this policy periodically to stay informed about how we protect your information.
          </p>

          <h2>10. Contact Us</h2>

          <p>
            If you have any questions or concerns about this Privacy Policy or our data practices,
            please contact us at <a href="mailto:support@ishortn.ink">support@ishortn.ink</a>.
          </p>
        </article>
      </Section>

      <Footer />
    </main>
  );
}
