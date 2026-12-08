import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadMedia } from './meta';

function simula(url: string) {
  const f = vi.fn(async (u: string) => {
    if (String(u).includes('graph.facebook.com')) return new Response(JSON.stringify({ url, mime_type: 'image/jpeg', file_size: 10 }));
    return new Response(new Uint8Array([1, 2, 3]));
  });
  vi.stubGlobal('fetch', f);
  vi.stubEnv('WHATSAPP_TOKEN', 'tok');
  return f;
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('download de mídia: o token só vai para a Meta', () => {
  it('aceita o endereço real das mídias do WhatsApp', async () => {
    simula('https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=1');
    await expect(downloadMedia('123', 1000)).resolves.toMatchObject({ mime: 'image/jpeg' });
  });
  it('recusa host de fora e http puro, sem enviar o token', async () => {
    for (const u of ['https://evil.example.com/x', 'http://lookaside.fbsbx.com/x', 'https://facebook.com.evil.com/x']) {
      const f = simula(u);
      await expect(downloadMedia('123', 1000)).rejects.toThrow('inesperado');
      expect(f).toHaveBeenCalledTimes(1);
      vi.unstubAllGlobals();
    }
  });
});
