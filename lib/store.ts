export const STORE_NAME = "Farmers Direct Hay and Feed";
export const STORE_PHONE_DISPLAY = "(352) 528-1255";
export const STORE_PHONE_TEL = "+13525281255";

// exact wording from the brief
export const CUSTOM_QUOTE_MESSAGE = `Call for a custom quote: ${STORE_PHONE_DISPLAY}`;

export function formatDollars(wholeDollars: number): string {
  return `$${wholeDollars.toLocaleString("en-US")}`;
}
