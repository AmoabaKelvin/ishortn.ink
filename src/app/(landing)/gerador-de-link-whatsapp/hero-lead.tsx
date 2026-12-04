import { cn } from "@/lib/utils";

import { leadClass } from "../_components/site-primitives";

// Date the wa.me format and the lead's claims were last checked against the WhatsApp help article.
export const UPDATED_ON = "2026-12-04";

export const WHATSAPP_HELP_URL = "https://faq.whatsapp.com/5913398998672934/";

const updatedOnLabel = new Date(UPDATED_ON).toLocaleDateString("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function HeroLead() {
  return (
    <>
      <p className={cn(leadClass, "mt-5 max-w-[60ch]")}>
        O link do WhatsApp tem o formato{" "}
        <span className="break-all font-mono">https://wa.me/55DDDNÚMERO</span> e abre a conversa com
        você sem a pessoa precisar salvar seu contato. Para deixar uma mensagem pronta, acrescente{" "}
        <span className="font-mono">?text=</span> e o texto. O gerador do iShortn monta o link e um
        QR code em PNG ou SVG, de graça, no seu navegador e sem cadastro. Se quiser um link curto
        que mostra quantas pessoas clicaram, encurte com uma conta grátis.
      </p>
      <p className="mt-4 text-pretty text-sm text-neutral-600">
        Formato descrito na{" "}
        <a
          href={WHATSAPP_HELP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-neutral-300 underline-offset-4 hover:text-neutral-900 hover:decoration-neutral-900"
        >
          Central de Ajuda do WhatsApp
        </a>{" "}
        &middot; Revisado em <time dateTime={UPDATED_ON}>{updatedOnLabel}</time>
      </p>
    </>
  );
}
