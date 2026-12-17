const ORDER_REFERENCE = /(BZ-[0-9]+)/g;

export interface TextPart {
  text: string;
  isOrderReference: boolean;
}

export function splitOrderReferences(text: string): TextPart[] {
  return text.split(ORDER_REFERENCE).filter(Boolean).map((part) => ({
    text: part,
    isOrderReference: /^BZ-[0-9]+$/.test(part),
  }));
}
