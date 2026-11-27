import { StoreLocationType } from '@prisma/client';
import { z } from 'zod';

export const storeTypeLabels: Record<StoreLocationType, string> = {
  NESTT_SHOWROOM: 'Nestt Showroom',
  FLAGSHIP_STORE: 'Flagship Store',
  AUTHORIZED_DEALER: 'Authorized Dealer',
  SERVICE_CENTRE: 'Service Centre',
};

const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform((value) => value || null);

function isGoogleMapsUrl(value: string, embed = false) {
  const url = URL.parse(value);
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port) return false;

  const google = /^(?:www\.|maps\.)?google\.(?:com|com\.bd)$/.test(url.hostname);
  if (embed) {
    return google && (
      /^\/maps\/embed(?:\/|$)/.test(url.pathname) ||
      (/^\/maps\/?$/.test(url.pathname) && url.searchParams.get('output') === 'embed')
    );
  }
  return url.hostname === 'maps.app.goo.gl'
    || (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps/'))
    || (google && (/^\/maps(?:\/|$)/.test(url.pathname) || url.hostname.startsWith('maps.')));
}

export const saveStoreSchema = z.object({
  type: z.enum(StoreLocationType),
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens'),
  showroomCode: optionalText(40).refine((value) => !value || /^[A-Z0-9_-]+$/.test(value), 'Use uppercase letters, numbers, hyphens or underscores'),
  email: optionalText(255).refine((value) => !value || z.email().safeParse(value).success, 'Enter a valid email address'),
  districtId: z.uuid(),
  location: z.string().trim().min(1).max(2000),
  number: optionalText(30).refine((value) => !value || /^\+?[\d().\s-]+$/.test(value) && /\d/.test(value), 'Enter a valid phone number'),
  openCloseRange: optionalText(180),
  mapUrl: z.string().trim().max(2000).refine((value) => isGoogleMapsUrl(value), 'Enter an HTTPS Google Maps link'),
  mapEmbedUrl: optionalText(2000).refine((value) => !value || isGoogleMapsUrl(value, true), 'Enter a Google Maps embed URL'),
  latitude: z.number().min(-90).max(90).nullish().transform((value) => value ?? null),
  longitude: z.number().min(-180).max(180).nullish().transform((value) => value ?? null),
  sortOrder: z.number().int().min(0).max(999999).default(0),
  isActive: z.boolean().default(true),
}).refine(({ latitude, longitude }) => (latitude === null) === (longitude === null), {
  path: ['longitude'],
  message: 'Provide both latitude and longitude, or leave both blank',
});

export type SaveStore = z.output<typeof saveStoreSchema>;
