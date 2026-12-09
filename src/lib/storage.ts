import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export type Bucket = 'wardrobe' | 'posts' | 'avatars' | 'moodboards';

/** Lets the user take or choose a photo. Returns a local URI or null. */
export async function pickImage(source: 'camera' | 'library'): Promise<string | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('Geef VELA toegang tot je camera in de instellingen van je telefoon.');
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9, allowsEditing: false };
  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return null;
  return result.assets[0].uri;
}

function base64ToBytes(b64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) lookup[chars.charCodeAt(i)] = i;
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = lookup[clean.charCodeAt(i)], b = lookup[clean.charCodeAt(i + 1)];
    const c = lookup[clean.charCodeAt(i + 2)], d = lookup[clean.charCodeAt(i + 3)];
    bytes[p++] = (a << 2) | (b >> 4);
    if (i + 2 < clean.length) bytes[p++] = ((b & 15) << 4) | (c >> 2);
    if (i + 3 < clean.length) bytes[p++] = ((c & 3) << 6) | d;
  }
  return bytes.subarray(0, p);
}

/**
 * Resizes the photo (max 1400px, JPEG) and uploads it to "<bucket>/<userId>/<random>.jpg".
 * Returns the storage path.
 */
export async function uploadImage(bucket: Bucket, userId: string, uri: string): Promise<string> {
  const ref = await ImageManipulator.manipulate(uri, { maxWidth: 1400, maxHeight: 1400 }).renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  if (!saved.base64) throw new Error('Foto verwerken is mislukt.');
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, base64ToBytes(saved.base64), {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return path;
}

// Small in-memory cache so lists don't request the same signed URL twice.
const cache = new Map<string, { url: string; expires: number }>();
const TTL = 60 * 60; // seconds

export async function signedUrls(bucket: Bucket, paths: string[]): Promise<Record<string, string>> {
  const now = Date.now();
  const out: Record<string, string> = {};
  const missing: string[] = [];
  for (const p of paths) {
    const hit = cache.get(`${bucket}/${p}`);
    if (hit && hit.expires > now) out[p] = hit.url;
    else missing.push(p);
  }
  if (missing.length) {
    const { data } = await supabase.storage.from(bucket).createSignedUrls(missing, TTL);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl) {
        out[row.path] = row.signedUrl;
        cache.set(`${bucket}/${row.path}`, { url: row.signedUrl, expires: now + (TTL - 120) * 1000 });
      }
    }
  }
  return out;
}

/** React hook: signed URLs for a list of private storage paths. */
export function useSignedUrls(bucket: Bucket, paths: (string | null | undefined)[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = paths.filter(Boolean).join('|');
  useEffect(() => {
    let active = true;
    const list = key ? key.split('|') : [];
    if (!list.length) return;
    signedUrls(bucket, list).then((u) => active && setUrls(u)).catch(() => {});
    return () => {
      active = false;
    };
  }, [bucket, key]);
  return urls;
}
