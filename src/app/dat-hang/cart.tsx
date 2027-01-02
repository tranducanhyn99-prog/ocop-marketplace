'use client';
import { cartCatalog } from './catalog';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { checkoutPreview } from '../../server/checkout';

type Item = { sku: string; name: string; quantity: number };
const cartKey = (owner: string) => 'mv-catalog-cart:' + owner;
const read = (owner: string): Item[] => {
  try {
    return JSON.parse(localStorage.getItem(cartKey(owner)) ?? '[]');
  } catch {
    return [];
  }
};
const save = (owner: string, items: Item[]) => localStorage.setItem(cartKey(owner), JSON.stringify(items));

// A public, random session marker lets other tabs discard stale checkout screens.
// The actual authentication cookie stays HttpOnly.
const marker = () => document.cookie.split('; ').find(c => c.startsWith('mv-cart-session='));
function useCartSession() {
  useEffect(() => {
    const initial = marker();
    function refresh() {
      if (marker() !== initial) location.reload();
    }
    const changes = window.cookieStore;
    changes?.addEventListener('change', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      changes?.removeEventListener('change', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
}

const vnd = (amount: number) => `${amount.toLocaleString('vi-VN')} đ`;

export function AddToCart({
  owner,
  sku,
  name,
  quantity = 1,
  limit = 1000,
}: {
  owner: string;
  sku: string;
  name: string;
  quantity?: number;
  limit?: number;
}) {
  useCartSession();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState('');
  function add(buyNow: boolean) {
    const list = read(owner);
    const existing = list.find((x) => x.sku === sku);
    if (quantity + (buyNow ? 0 : (existing?.quantity ?? 0)) > Math.min(limit, 1000)) {
      setNotice('Số lượng vượt tồn có thể mua.');
      return;
    }
    setNotice('');
    if (!buyNow && !existing && list.length >= 30) {
      router.push('/dat-hang');
      return;
    }
    if (!buyNow)
      save(owner,
        existing
          ? list.map((x) => (x.sku === sku ? { ...x, quantity: x.quantity + quantity } : x))
          : [...list, { sku, name, quantity }],
      );
    if (buyNow) {
      sessionStorage.setItem('mv-buy-now', JSON.stringify({ owner, sku, name, quantity, session: marker() }));
      router.push('/dat-hang?mua-ngay=1');
    } else setSaved(true);
  }
  return (
    <>
      <button type="button" onClick={() => add(false)}>
        Thêm vào giỏ đã công bố
      </button>{' '}
      <button type="button" onClick={() => add(true)}>
        Mua ngay
      </button>
      {notice && <p role="alert">{notice}</p>}
      {saved && <Link href="/dat-hang"> Đã thêm · Xem giỏ</Link>}
    </>
  );
}

type Preview = Awaited<ReturnType<typeof checkoutPreview>>;
export function CheckoutCart({
  addresses,
  buyNow,
  owner,
  sandbox,
}: {
  owner: string;
  sandbox: boolean;
  addresses: { id: string; address: string; province: string }[];
  buyNow: boolean;
}) {
  const guest = owner === 'guest';
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof cartCatalog>>>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [address, setAddress] = useState(addresses[0]?.id ?? '');
  const province = addresses.find((a) => a.id === address)?.province ?? '';
  const [service, setService] = useState('standard');
  const [preview, setPreview] = useState<Preview>();
  const [key, setKey] = useState('');
  const [common, setCommon] = useState('');
  const [methods, setMethods] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [pending, setPending] = useState(false);
  const basket = items.map((x) => x.sku).join(',');
  useEffect(() => {
    let cancelled = false;
    if (basket)
      cartCatalog(basket.split(','))
        .then((rows) => {
          if (!cancelled) setCatalog(rows);
        })
        .catch(() => {
          if (!cancelled) setMsg('Không tải được giá hiện tại.');
        });
    return () => {
      cancelled = true;
    };
  }, [basket]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const item = sessionStorage.getItem('mv-buy-now');
      try {
        const pendingItem = item ? JSON.parse(item) : null;
        const transfer = !guest && sessionStorage.getItem('mv-guest-checkout') === (buyNow ? 'buy' : 'cart');
        if (!guest) sessionStorage.removeItem('mv-guest-checkout');
        if (transfer && !buyNow && !read(owner).length) {
          save(owner, read('guest'));
          localStorage.removeItem(cartKey('guest'));
        }
        if (transfer && buyNow && pendingItem?.owner === 'guest') {
          pendingItem.owner = owner;
          pendingItem.session = marker();
          sessionStorage.setItem('mv-buy-now', JSON.stringify(pendingItem));
        }
        const valid = pendingItem?.owner === owner && pendingItem.session === marker();
        if (pendingItem && !valid) sessionStorage.removeItem('mv-buy-now');
        setItems(buyNow ? (valid ? [pendingItem] : []) : read(owner));
      } catch {
        setItems([]);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [buyNow, owner, guest]);
  useCartSession();
  const router = useRouter();
  const invalidate = () => setPreview(undefined);
  const change = (next: Item[]) => {
    setItems(next);
    if (!buyNow) save(owner, next);
    else if (next.length) sessionStorage.setItem('mv-buy-now', JSON.stringify({ ...next[0], owner }));
    else sessionStorage.removeItem('mv-buy-now');
    invalidate();
  };
  async function submit(confirm: boolean) {
    setPending(true);
    setMsg('');
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: confirm ? 'confirm' : 'preview',
          address,
          province,
          service,
          lines: items.map(({ sku, quantity }) => ({ sku, quantity })),
          ...(confirm
            ? {
                accepted: preview?.revision,
                key,
                ...(common
                  ? { common }
                  : {
                      methods: Object.fromEntries(
                        (preview?.groups ?? []).map((g) => [g.key, methods[g.key] ?? 'cod']),
                      ),
                    }),
              }
            : {}),
        }),
      });
      const body = await response.json();
      if (response.status === 409) {
        setCatalog(await cartCatalog(items.map((x) => x.sku)));
        setPreview(body.preview);
        setKey(crypto.randomUUID());
        setMsg('Giá hoặc điều kiện giao đã thay đổi. Kiểm tra lại rồi xác nhận.');
        return;
      }
      if (!response.ok) {
        setMsg(body.error ?? 'Chưa xử lý được yêu cầu.');
        return;
      }
      if (!confirm) {
        setPreview(body);
        setKey(crypto.randomUUID());
        return;
      }
      if (!buyNow) {
        const ordered = new Set(preview?.groups.flatMap((g) => g.lines.map((l) => l.sku)));
        save(owner,
          read(owner).flatMap((x) => {
            const quantity =
              x.quantity - (ordered.has(x.sku) ? (items.find((i) => i.sku === x.sku)?.quantity ?? 0) : 0);
            return quantity > 0 ? [{ ...x, quantity }] : [];
          }),
        );
      } else sessionStorage.removeItem('mv-buy-now');
      router.push('/don-hang');
    } catch {
      setMsg('Không kết nối được; thử lại cùng yêu cầu.');
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <p>
        <Link href="/tim-kiem">Tìm đặc sản</Link> · <Link href="/don-hang">Đơn của tôi</Link>
      </p>
      {!items.length && <p>Giỏ chưa có sản phẩm đã công bố.</p>}
      <fieldset disabled={pending}>
        <legend>{buyNow ? 'Sản phẩm mua ngay' : 'Giỏ sản phẩm đã công bố'}</legend>
        {Array.from(new Set(items.map((x) => catalog.find((c) => c.sku === x.sku)?.shop))).map((shop) => (
          <section key={shop ?? 'unavailable'}>
            <h2>{catalog.find((c) => c.shop === shop)?.store ?? 'Chưa xác định gian hàng'}</h2>
            {items
              .filter((x) => catalog.find((c) => c.sku === x.sku)?.shop === shop)
              .map((x) => {
                const row = catalog.find((c) => c.sku === x.sku);
                return (
                  <div key={x.sku}>
                    <p>
                      {row
                        ? vnd(row.price) +
                          ' · Còn ' +
                          row.available +
                          ' · Tạm tính ' +
                          vnd(row.price * x.quantity)
                        : 'Đang kiểm tra hoặc đã ngừng bán'}
                    </p>
                    <label>
                      {row?.name ?? x.name}
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={x.quantity}
                        onChange={(e) =>
                          change(
                            items.map((y) =>
                              y.sku === x.sku
                                ? {
                                    ...y,
                                    quantity: Math.min(1000, Math.max(1, Math.trunc(Number(e.target.value)))),
                                  }
                                : y,
                            ),
                          )
                        }
                      />
                    </label>
                    <button onClick={() => change(items.filter((y) => y.sku !== x.sku))}>Bỏ {x.name}</button>
                  </div>
                );
              })}
          </section>
        ))}
        {guest ? (
          <Link onClick={() => sessionStorage.setItem('mv-guest-checkout', buyNow ? 'buy' : 'cart')} href={'/tai-khoan?next=' + encodeURIComponent('/dat-hang' + (buyNow ? '?mua-ngay=1' : ''))}>
            Đăng nhập để đặt hàng
          </Link>
        ) : (
          <>
            {!addresses.length && (
              <p>
                <Link href="/dia-chi">Thêm địa chỉ nhận và xác minh điện thoại</Link>
              </p>
            )}
            <label>
              Địa chỉ đã lưu
              <select
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  invalidate();
                }}
              >
                <option value="">Chọn địa chỉ</option>
                {addresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.address}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dịch vụ giao
              <select
                value={service}
                onChange={(e) => {
                  setService(e.target.value);
                  invalidate();
                }}
              >
                <option value="standard">Tiêu chuẩn</option>
                <option value="express">Giao nhanh</option>
              </select>
            </label>
            <button disabled={!items.length || !address || !province} onClick={() => submit(false)}>
              Xem đơn dự kiến
            </button>
            {preview && (
              <>
                <h2>Đơn dự kiến</h2>
                {preview.blocked.map((b) => (
                  <p key={b.sku}>
                    {items.find((x) => x.sku === b.sku)?.name}: {b.reason} Tồn đủ điều kiện: {b.available}. Vẫn
                    giữ trong giỏ.
                  </p>
                ))}
                {preview.groups.length > 0 && (
                  <label>
                    Trả chung
                    <select
                      value={common}
                      onChange={(e) => {
                        setCommon(e.target.value);
                        setKey(crypto.randomUUID());
                      }}
                    >
                      <option value="">Chọn riêng từng đơn</option>
                      <option value="vietqr">VietQR mô phỏng</option>
                      <option value="sandbox">{sandbox ? "VNPAY Sandbox" : "VNPAY mô phỏng"}</option>
                    </select>
                  </label>
                )}
                {preview.groups.map((g, i) => (
                  <article key={g.key}>
                    <h3>
                      Đơn {i + 1} · {catalog.find((c) => c.shop === g.shop)?.store}
                    </h3>
                    <ul>
                      {g.lines.map((l) => (
                        <li key={l.sku}>
                          {l.name} · {l.code} × {l.quantity} · {vnd(l.unitPrice)}
                        </li>
                      ))}
                    </ul>
                    <p>
                      Giao dự kiến trong {g.etaHours} giờ (chuẩn bị {g.preparationHours} giờ, vận chuyển {g.hours} giờ) · Phí {vnd(g.fee)} · Tổng {vnd(g.total)}
                    </p>
                    {!common && (
                      <label>
                        Phương thức đơn {i + 1}
                        <select
                          value={methods[g.key] ?? 'cod'}
                          onChange={(e) => {
                            setMethods({ ...methods, [g.key]: e.target.value });
                            setKey(crypto.randomUUID());
                          }}
                        >
                          <option value="cod">COD</option>
                          <option value="vietqr">VietQR mô phỏng</option>
                          <option value="sandbox">{sandbox ? "VNPAY Sandbox" : "VNPAY mô phỏng"}</option>
                        </select>
                      </label>
                    )}
                  </article>
                ))}
                <strong>Tổng cần trả {vnd(preview.groups.reduce((total, g) => total + g.total, 0))}</strong>
                <button disabled={!preview.groups.length} onClick={() => submit(true)}>
                  Xác nhận đặt hàng
                </button>
              </>
            )}
          </>
        )}
      </fieldset>
      {msg && <p role="alert">{msg}</p>}
    </>
  );
}
export function Repurchase({ owner, lines }: { owner: string; lines: Item[] }) {
  useCartSession();
  const router = useRouter();
  const [error, setError] = useState('');
  async function add() {
    const current = await cartCatalog(lines.map((l) => l.sku));
    const list = read(owner);
    for (const line of lines) {
      const row = current.find((r) => r.sku === line.sku);
      const item = list.find((x) => x.sku === line.sku);
      const quantity = (item?.quantity ?? 0) + line.quantity;
      if (!row || quantity > Math.min(1000, row.available) || (!item && list.length >= 30)) {
        setError('Chưa thêm vào giỏ. Kiểm tra tồn và sức chứa giỏ cho ' + line.name);
        return;
      }
      if (item) item.quantity = quantity;
      else list.push({ ...line, name: row.name });
    }
    save(owner, list);
    router.push('/dat-hang');
  }
  return (
    <>
      <button onClick={add}>Mua lại theo giá hiện tại</button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
