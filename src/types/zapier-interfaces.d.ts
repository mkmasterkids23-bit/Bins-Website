import type { DetailedHTMLProps, HTMLAttributes } from "react";

/**
 * Declarations for the Zapier Interfaces web components
 * (https://interfaces.zapier.com/assets/web-components/zapier-interfaces/zapier-interfaces.esm.js)
 *
 * Attributes verified from the published bundle:
 *   chatbot-id, height, width, is-popup, style-override, tracked-params
 * Properties: isOpen, isLoading, isReady, showNudge, isMobile,
 *   closedDimensions, iframeDimensions
 */
type ZapierChatbotEmbedAttributes = DetailedHTMLProps<
  HTMLAttributes<HTMLElement>,
  HTMLElement
> & {
  /** The chatbot to embed, e.g. "cmutk75ly001sq4h6owicvvz2" */
  "chatbot-id"?: string;
  /** Render as a bottom-right popup that expands when its launcher is clicked */
  "is-popup"?: string;
  /** Inline CSS applied to the underlying iframe, e.g. "bottom: 16px; right: 16px;" */
  "style-override"?: string;
  /** Comma separated list of query params to forward to the chatbot */
  "tracked-params"?: string;
  /** Closed-state size, e.g. "105px" (ignored when `is-popup` is set) */
  width?: string;
  /** Closed-state size, e.g. "105px" (ignored when `is-popup` is set) */
  height?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "zapier-interfaces-chatbot-embed": ZapierChatbotEmbedAttributes;
    }
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "zapier-interfaces-chatbot-embed": ZapierChatbotEmbedAttributes;
    }
  }
}

export {};
