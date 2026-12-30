/**
 * Gerador padrão Banco Central (BR Code / EMV) para Pix estático com valor opcional.
 * Funciona 100% no navegador sem expor chaves privadas ou servidores externos.
 */
function emvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function normalizePixPhoneKey(rawKey: string, keyType: string): string {
  const trimmed = rawKey.trim();
  if (keyType.toLowerCase() !== 'celular') return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length >= 12) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 12) return `+55${digits.slice(1)}`;
  if (digits.length === 11) return `+55${digits}`;
  return trimmed;
}

export function buildPixBrCode(options: {
  key: string;
  keyType: string;
  merchantName: string;
  merchantCity?: string;
  amount?: number;
  description?: string;
  txid?: string;
}): string {
  const pixKey = normalizePixPhoneKey(options.key, options.keyType);
  const name = options.merchantName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .slice(0, 25) || 'CEU DOS DOCES';
  const city = (options.merchantCity || 'BRASIL')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .slice(0, 15) || 'BRASIL';
  const txid = (options.txid || 'CEUDOSDOCES').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***';

  let merchantInfo = emvField('00', 'br.gov.bcb.pix') + emvField('01', pixKey);
  if (options.description) {
    const cleanDesc = options.description
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .slice(0, 30);
    merchantInfo += emvField('02', cleanDesc);
  }

  let payload =
    emvField('00', '01') +
    emvField('26', merchantInfo) +
    emvField('52', '0000') +
    emvField('53', '986'); // BRL

  if (options.amount && options.amount > 0) {
    payload += emvField('54', options.amount.toFixed(2));
  }

  payload +=
    emvField('58', 'BR') +
    emvField('59', name) +
    emvField('60', city) +
    emvField('62', emvField('05', txid)) +
    '6304';

  return payload + crc16Ccitt(payload);
}
