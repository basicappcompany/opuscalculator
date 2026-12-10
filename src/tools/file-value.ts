/**
 * How a file chosen in a tool's file field travels as a plain string, so a tool's run() stays a pure function of strings.
 * The widget reads the file on the visitor's device (nothing is uploaded) and stores "name|type|base64". An empty string means
 * no file has been chosen.
 */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
/** A field that takes several files (field.multiple) holds one file value per line, within these limits. */
export const MAX_FILES = 30;
export const MAX_TOTAL_BYTES = 10 * 1024 * 1024;

/** A picture read for its pixels is shrunk so its longest side is at most this many pixels (256 by 256 is 256 KB of colour). */
export const MAX_PIXEL_SIDE = 256;

export interface Pixels {
  width: number;
  height: number;
  /** Red, green, blue and alpha of each pixel, row by row. */
  data: Uint8ClampedArray;
}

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

/** The pixels travel as a fourth part of the file value, "width:height:base64". A tool that asks for them (field.pixels) gets them. */
export function encodePixels(value: string, width: number, height: number, rgba: Uint8ClampedArray): string {
  let bin = '';
  for (let i = 0; i < rgba.length; i += 0x8000) bin += String.fromCharCode(...rgba.subarray(i, i + 0x8000));
  return `${value}|${width}:${height}:${btoa(bin)}`;
}

export function decodePixels(value: string | undefined): Pixels | null {
  const part = value?.split('|')[3];
  if (!part) return null;
  const [w, h, b64] = part.split(':');
  const width = Number(w);
  const height = Number(h);
  if (!(width >= 1 && height >= 1) || b64 === undefined) return null;
  const bin = atob(b64);
  if (bin.length !== width * height * 4) return null;
  const data = new Uint8ClampedArray(bin.length);
  for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
  return { width, height, data };
}

/** The files of a field that takes several, in the order they were chosen. An empty value is no files. */
export function decodeFiles(value: string | undefined): ChosenFile[] {
  if (!value) return [];
  return value
    .split('\n')
    .map((one) => decodeFile(one))
    .filter((x): x is ChosenFile => x !== null);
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
