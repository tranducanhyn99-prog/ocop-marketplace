import { test, expect, vi, afterEach } from 'vitest';
import { demoRecipient, transferReference, vietQrPayload } from '../src/server/vietqr';

const id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
afterEach(()=>vi.unstubAllEnvs());

test('demo is local and cannot accept a real recipient account',()=>{
  vi.stubEnv('MV_VIETQR_DEMO_ACCOUNT','DEMO1234');
  expect(demoRecipient()).toBe('DEMO1234');
  vi.stubEnv('MV_VIETQR_DEMO_ACCOUNT','123456789');
  expect(demoRecipient()).toBe('DEMO0001');
});

test('dynamic transfer includes the exact VND amount and unique reference',()=>{
  vi.stubEnv('MV_VIETQR_DEMO_ACCOUNT','DEMO0001');
  const ref=transferReference(id);
  expect(ref).toMatch(/^[A-Z0-9]{25}$/);
  expect(transferReference(id.slice(0,-1)+'0')).not.toBe(ref);
  expect(vietQrPayload(id,550000)).toBe('00020101021238520010A000000727012200060000000108DEMO00010208QRIBFTTA530370454065500005802VN62290825F5LXX1ZZ5LWCD3UT5MYEKXGXR6304E2EA');
  expect(()=>vietQrPayload(id,0)).toThrow();
  expect(()=>vietQrPayload(id,1.5)).toThrow();
});
