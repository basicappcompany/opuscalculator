/**
 * How a file chosen in a tool's file field travels as a plain string, so a tool's run() stays a pure function of strings.
 * The widget reads the file on the visitor's device (nothing is uploaded) and stores "name|type|base64". An empty string means
 * no file has been chosen.
 */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export interface ChosenFile {
  name: string;
  type: string;
  bytes: Uint8Array;
}

export function encodeFile(name: string, type: string, bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `${encodeURIComponent(name)}|${encodeURIComponent(type)}|${btoa(bin)}`;
}

export function decodeFile(value: string | undefined): ChosenFile | null {
  if (!value) return null;
  const [name, type, b64] = value.split('|');
  if (name === undefined || type === undefined || b64 === undefined) return null;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { name: decodeURIComponent(name), type: decodeURIComponent(type), bytes };
}
