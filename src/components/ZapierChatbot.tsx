"use client";

import Script from "next/script";

const ZAPIER_INTERFACES_SRC =
  "https://interfaces.zapier.com/assets/web-components/zapier-interfaces/zapier-interfaces.esm.js";

/** Replace with your own Zapier Interfaces chatbot id if needed. */
const CHATBOT_ID = "cmutk75ly001sq4h6owicvvz2";

/**
 * Zapier Interfaces chatbot rendered as a bottom-right popup.
 *
 * The `<zapier-interfaces-chatbot-embed is-popup="true">` web component ships its
 * own launcher button (fixed to the bottom-right corner, above every other
 * floating action on the page). Clicking that launcher expands the embedded
 * chatbot into a `min(409px, 100vw - 16px)` x `min(620px, 100vh - 16px)` panel.
 *
 * Note: the component does not expose an external "open" command — the inner
 * chatbot app owns its own open/close state and only notifies the host element
 * via `postMessage("zChatbotOpened" | "zChatbotClosed")`. That is why we let
 * Zapier render its own launcher rather than driving it from a custom button.
 */
export default function ZapierChatbot({
  chatbotId = CHATBOT_ID,
}: {
  chatbotId?: string;
}) {
  return (
    <>
      <Script
        src={ZAPIER_INTERFACES_SRC}
        type="module"
        strategy="afterInteractive"
      />
      {/*
        The custom element is upgraded in place once the module above defines it,
        so it is safe to render the tag before the script has finished loading.
      */}
      <zapier-interfaces-chatbot-embed
        is-popup="true"
        chatbot-id={chatbotId}
      />
    </>
  );
}
