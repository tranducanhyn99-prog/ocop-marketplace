'use client';

import { useActionState } from 'react';

export function PhoneForm({ action }: { action: (state: { message: string }, form: FormData) => Promise<{ message: string }> }) {
  const [state, submit, pending] = useActionState(action, { message: '' });
  return <form action={submit}>
    <label>Số điện thoại<input name="phone" type="tel" required/></label>
    <button disabled={pending}>Tạo mã mô phỏng</button>
    {state.message && <p role="status">{state.message}</p>}
  </form>;
}
