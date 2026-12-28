'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { QueryClient, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Compass,
  Home,
  MapPin,
  Menu,
  Plus,
  Search,
  ShoppingBag,
  Star,
  UserRound,
} from 'lucide-react';
import Operations, { roles, type Role } from './Operations';
import { type Cart, type Product, deliveries, money, productList } from './catalog';
import './market.css';

type View =
  | 'Trang chủ'
  | 'Khám phá'
  | 'Giỏ hàng'
  | 'Thông báo'
  | 'Tài khoản'
  | 'Chi tiết'
  | 'Tóm tắt'
  | Role;
const navigation = [
  ['Trang chủ', Home],
  ['Khám phá', Compass],
  ['Giỏ hàng', ShoppingBag],
  ['Thông báo', Bell],
  ['Tài khoản', UserRound],
] as const;
const filters = ['Tất cả', 'Trái cây', 'OCOP', 'Cà phê', 'Mật ong'];

function Photo({ item }: { item: Product }) {
  return (
    <Image
      className="photo"
      src={`/market/${item.id}.webp`}
      alt={item.name}
      width={640}
      height={480}
      unoptimized
    />
  );
}

export default function Market() {
  const [client] = useState(() => new QueryClient());
  const catalog = useQuery(
    {
      queryKey: ['demo-products'],
      queryFn: async ({ signal }) => {
        const response = await fetch('/api/demo/products', { signal });
        if (!response.ok) throw new Error('Không tải được sản phẩm');
        return productList.parse(await response.json());
      },
      staleTime: Infinity,
      networkMode: 'always',
      retry: false,
    },
    client,
  );
  const products = catalog.data ?? [];
  const [view, setView] = useState<View>('Trang chủ');
  const [role, setRole] = useState<Role>('HTX');
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState<Product>();
  const [cart, setCart] = useState<Cart>({});
  const [local, setLocal] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Tất cả');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 2400);
    return () => window.clearTimeout(timer);
  }, [notice, cart]);
  const count = Object.values(cart).reduce((n, qty) => n + qty, 0);
  const orders = deliveries(products, cart, local);
  const operating = roles.some((r) => r === view);
  const visible = products.filter((item) => {
    const matches =
      filter === 'Tất cả' ||
      (filter === 'OCOP' && item.ocop) ||
      (filter === 'Trái cây' && item.fresh) ||
      item.name.startsWith(filter);
    return matches && item.name.toLowerCase().includes(search.trim().toLowerCase());
  });

  function go(target: View) {
    setView(target);
    setNotice('');
    if (target === 'Trang chủ') {
      setFilter('Tất cả');
      setSearch('');
    }
    window.scrollTo(0, 0);
  }
  function changeRole(target: Role) {
    setRole(target);
    go(target);
  }
  function adjust(item: Product, delta: number) {
    setCart((previous) => ({ ...previous, [item.id]: Math.max(0, (previous[item.id] || 0) + delta) }));
    setNotice(delta > 0 ? 'Đã thêm ' + item.name + ' vào giỏ' : 'Đã cập nhật giỏ hàng');
  }
  const feedback = catalog.isFetching ? (
    <p className="feedback" role="status">
      Đang tải sản phẩm…
    </p>
  ) : catalog.isError ? (
    <div className="feedback" role="alert">
      Không tải được sản phẩm. <button onClick={() => catalog.refetch()}>Thử lại</button>
    </div>
  ) : !products.length ? (
    <p className="feedback" role="status">
      Chưa có sản phẩm.
    </p>
  ) : null;
  const address = (
    <label className="destination">
      <MapPin size={18} />
      <select
        aria-label="Địa chỉ giao hàng"
        value={local ? 'local' : 'far'}
        onChange={(e) => setLocal(e.target.value === 'local')}
      >
        <option value="local">Đà Lạt</option>
        <option value="far">Hà Nội</option>
      </select>
    </label>
  );
  const cartButton = (
    <button aria-label={`Giỏ hàng, ${count} sản phẩm`} onClick={() => go('Giỏ hàng')}>
      <ShoppingBag />
      {count}
    </button>
  );

  return (
    <>
      <header>
        <div className="wrap toolbar">
          <button className="brand" onClick={() => go('Trang chủ')}>
            <Image src="/market/logo.svg" alt="" width={43} height={40} />
            Miền Việt
          </button>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              setFilter('Tất cả');
              go('Khám phá');
            }}
          >
            <input
              aria-label="Tìm đặc sản"
              placeholder="Tìm đặc sản địa phương…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button aria-label="Tìm kiếm">
              <Search size={21} />
            </button>
          </form>
          {address}
          {cartButton}
          <button className="desktop" onClick={() => go('Tài khoản')}>
            <UserRound size={19} />
            Tài khoản
          </button>
        </div>
        <nav className="wrap links" aria-label="Khu vực">
          <a href="/tim-kiem">Tìm trong danh mục đã công bố</a>
          <Link href="/bo-suu-tap">Bộ sưu tập đặc sản</Link>
          {(['Trang chủ', 'Khám phá'] as const).map((v) => (
            <button key={v} aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}>
              {v}
            </button>
          ))}
          <button
            onClick={() => {
              setSearch('');
              setFilter('OCOP');
              go('Khám phá');
            }}
          >
            Sản phẩm OCOP
          </button>
          <button onClick={() => changeRole('HTX')}>Kênh HTX</button>
          <button onClick={() => changeRole('Kiểm duyệt')}>Quản trị</button>
        </nav>
      </header>
      <main className="wrap">
        <div className="toast" role="status">
          {notice}
        </div>
        {view === 'Trang chủ' && (
          <section className="hero">
            <h1>
              Tinh hoa địa phương,
              <br />
              kết nối mọi miền
            </h1>
            <p>Đặc sản theo mùa từ hợp tác xã và người sản xuất.</p>
            <button onClick={() => go('Khám phá')}>
              Khám phá ngay <ArrowRight size={19} />
            </button>
          </section>
        )}
        {(view === 'Trang chủ' || view === 'Khám phá') && (
          <>
            <div className="heading">
              <h2>{view === 'Trang chủ' ? 'Đặc sản vào mùa' : 'Khám phá đặc sản'}</h2>
              <div className="filters">
                {filters.map((f) => (
                  <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
            {feedback}
            <div className="products">
              {visible.map((item) => (
                <article key={item.id}>
                  <button
                    className="product"
                    onClick={() => {
                      setSelected(item);
                      go('Chi tiết');
                    }}
                  >
                    <Photo item={item} />
                    {item.ocop && (
                      <span className="badge">
                        <Award size={16} />
                        OCOP {item.ocop} sao
                      </span>
                    )}
                    <span className="meta">
                      HTX Đồi Nắng{' '}
                      <span aria-label="Điểm người mua">
                        <Star size={15} fill="#d4a039" stroke="#986209" />
                        {item.rating}
                      </span>
                    </span>
                    <strong>{item.name}</strong>
                    <small>{item.unit}</small>
                    <b>{money(item.price)}</b>
                  </button>
                  <button
                    className="add"
                    aria-label={'Thêm ' + item.name}
                    onClick={() => adjust(item, 1)}
                  >
                    <Plus />
                  </button>
                </article>
              ))}
            </div>
            {!feedback && !visible.length && (
              <p role="status">
                Chưa tìm thấy sản phẩm. <button onClick={() => go('Trang chủ')}>Xóa bộ lọc</button>
              </p>
            )}
          </>
        )}
        {view === 'Chi tiết' && selected && (
          <section className="panel detail">
            <Photo item={selected} />
            <div>
              <button onClick={() => go('Khám phá')}>
                <ArrowLeft /> Quay lại
              </button>
              <h1>{selected.name}</h1>
              <p>HTX Đồi Nắng · Lâm Đồng</p>
              <p>
                {selected.unit} · {selected.fresh ? 'Giao nhanh trong Đà Lạt' : 'Giao tiêu chuẩn'}
              </p>
              <h2>{money(selected.price)}</h2>
              <button className="primary" onClick={() => adjust(selected, 1)}>
                Thêm vào giỏ
              </button>
              <button onClick={() => go('Giỏ hàng')}>Xem giỏ ({count})</button>
            </div>
          </section>
        )}
        {(view === 'Giỏ hàng' || view === 'Tóm tắt') && (
          <section className="panel">
            <h1>{view === 'Giỏ hàng' ? view : 'Tóm tắt đơn hàng'}</h1>
            {!orders.length && <p>Giỏ hàng đang trống.</p>}
            {orders.length > 0 && (
              <>
                <div className="row">HTX Đồi Nắng {address}</div>
                {orders.map((order) => (
                  <section className="order" key={String(order.fresh)}>
                    <h3>{order.fresh ? 'Hàng tươi · Giao nhanh' : 'Hàng thường · Giao tiêu chuẩn'}</h3>
                    {order.items.map((item) => (
                      <div className="row" key={item.id}>
                        <span>
                          {item.name} × {cart[item.id]}
                        </span>
                        {view === 'Giỏ hàng' && (
                          <div>
                            <button aria-label={'Giảm ' + item.name} onClick={() => adjust(item, -1)}>
                              −
                            </button>
                            <button aria-label={'Tăng ' + item.name} onClick={() => adjust(item, 1)}>
                              +
                            </button>
                          </div>
                        )}
                        <span>{money(item.price * cart[item.id])}</span>
                      </div>
                    ))}
                    {order.allowed ? (
                      <>
                        <p>Phí giao {money(order.fee)}</p>
                        <strong>Thu khi nhận hàng · {money(order.total)}</strong>
                      </>
                    ) : (
                      <p role="alert">
                        Hàng tươi ngoài vùng giao. Chọn Đà Lạt hoặc bỏ hàng tươi khỏi giỏ.
                      </p>
                    )}
                  </section>
                ))}
                {orders.every((order) => order.allowed) && (
                  <h2>Tổng cộng {money(orders.reduce((sum, o) => sum + o.total, 0))}</h2>
                )}
                {view === 'Giỏ hàng' ? (
                  <button
                    className="primary"
                    disabled={orders.some((o) => !o.allowed)}
                    onClick={() => go('Tóm tắt')}
                  >
                    Xem tóm tắt
                  </button>
                ) : (
                  <button onClick={() => go('Giỏ hàng')}>Sửa giỏ hàng</button>
                )}
              </>
            )}
            <button onClick={() => go('Trang chủ')}>Tiếp tục mua</button>
          </section>
        )}
        <div hidden={!operating}>
          <div className="workspace">
            <aside>
              <button
                aria-expanded={!collapsed}
                aria-label="Thanh bên"
                onClick={() => setCollapsed(!collapsed)}
              >
                <Menu />
                {!collapsed && 'Đổi vai trò mẫu'}
              </button>
              {!collapsed &&
                roles.map((r) => (
                  <button key={r} aria-pressed={r === role} onClick={() => changeRole(r)}>
                    {r}
                  </button>
                ))}
            </aside>
            <div className="operations">
              <Operations role={role} switchRole={changeRole} />
              {operating && role !== 'Thành viên' && (
                <section className="panel stock">
                  <h2>{role === 'HTX' ? 'Sản phẩm của HTX' : 'Sản phẩm đang hiển thị'}</h2>
                  {feedback ?? (
                    <table>
                      <thead>
                        <tr>
                          <th>Sản phẩm</th>
                          <th>Quy cách</th>
                          <th>Giá bán</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((item) => (
                          <tr key={item.id}>
                            <th scope="row">{item.name}</th>
                            <td>{item.unit}</td>
                            <td>{money(item.price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
        {view === 'Tài khoản' && (
          <section className="panel">
            <a href="/tai-khoan">Đăng nhập hoặc tạo tài khoản</a>
            <h1>Chọn vai trò mẫu</h1>
            {roles.map((r) => (
              <button key={r} onClick={() => changeRole(r)}>
                {r}
              </button>
            ))}
          </section>
        )}
        {view === 'Thông báo' && (
          <section className="panel">
            <h1>Thông báo</h1>
            <p>Chưa có thông báo mới.</p>
          </section>
        )}
      </main>
      <footer className="wrap">Miền Việt · Dữ liệu, chứng nhận và đơn hàng giả lập</footer>
      <nav className="bottom" aria-label="Điều hướng điện thoại">
        {navigation.map(([v, Icon]) => (
          <button key={v} aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}>
            <Icon size={21} />
            {v}
            {v === 'Giỏ hàng' && count > 0 && ' (' + count + ')'}
          </button>
        ))}
      </nav>
    </>
  );
}
