import QRCode from 'qrcode';

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(id: string, value: string): string {
  return `${id}${value.length.toString().padStart(2, '0')}${value}`;
}

/**
 * Generates an EMVCo compliant Thai PromptPay QR payload string.
 * Supports 10-digit Thai mobile numbers (e.g. 0812345678), 13-digit National ID / Tax ID, or 15-digit e-Wallet ID.
 */
export function buildPromptPayPayload(target: string, amount?: number): string {
  const digits = target.replace(/\D/g, '');
  let targetField = '';

  if (digits.length >= 15) {
    targetField = tlv('03', digits.slice(0, 15));
  } else if (digits.length >= 13) {
    targetField = tlv('02', digits.slice(0, 13));
  } else {
    const mobile = digits.replace(/^0/, '66').padStart(13, '0');
    targetField = tlv('01', mobile);
  }

  const merchantInfo = tlv('00', 'A000000677010111') + targetField;

  const parts = [
    tlv('00', '01'), // Payload Format Indicator
    tlv('01', amount && amount > 0 ? '12' : '11'), // 12 = Dynamic (with amount), 11 = Static
    tlv('29', merchantInfo),
    tlv('58', 'TH'),
    tlv('53', '764'), // THB
  ];

  if (amount && Number.isFinite(amount) && amount > 0) {
    parts.push(tlv('54', amount.toFixed(2)));
  }

  const raw = `${parts.join('')}6304`;
  return `${raw}${crc16Ccitt(raw)}`;
}

export async function generatePromptPayQrDataUrl(
  promptpayId: string,
  amount?: number,
): Promise<string> {
  const payload = buildPromptPayPayload(promptpayId || '0918372195', amount);
  return QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    color: {
      dark: '#1C3D2E',
      light: '#FFFFFF',
    },
  });
}
