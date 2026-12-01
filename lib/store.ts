// Printed number on the site. Their click-to-call link dials (352) 558-9768,
// asked the client which one is right.
export const STORE_NAME = "Farmers Direct Hay and Feed";
export const STORE_PHONE_DISPLAY = "(352) 528-1255";
export const STORE_PHONE_TEL = "+13525281255";

export function formatDollars(wholeDollars: number): string {
  return `$${wholeDollars.toLocaleString("en-US")}`;
}
