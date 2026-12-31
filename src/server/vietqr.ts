// Offline demo. Keep a non-bank BIN and a fictional account even on misconfiguration.
export function demoRecipient() {
  const value = process.env.MV_VIETQR_DEMO_ACCOUNT;
  return value && /^DEMO[0-9]{4,12}$/.test(value) ? value : 'DEMO0001';
}

// Encode the entire payment UUID in the 25 characters available for field 62.08.
export function transferReference(id: string) {
  return BigInt('0x' + id.replaceAll('-', '')).toString(36).toUpperCase().padStart(25, '0');
}

function field(tag: string, value: string) {
  return tag + String(value.length).padStart(2, '0') + value;
}

function crc16(text: string) {
  let crc = 0xffff;
  for (const c of text) {
    crc ^= c.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++)
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function vietQrPayload(id: string, amount: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0 || String(amount).length > 13)
    throw new RangeError('Số tiền VietQR không hợp lệ.');
  const account = field('00', '000000') + field('01', demoRecipient());
  const merchant = field('00', 'A000000727') + field('01', account) + field('02', 'QRIBFTTA');
  const body = '000201010212' + field('38', merchant) + field('53', '704') +
    field('54', String(amount)) + field('58', 'VN') + field('62', field('08', transferReference(id))) + '6304';
  return body + crc16(body);
}
