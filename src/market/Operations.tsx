import { useReducer, useState } from 'react';
import { transition } from './workflow';

export const roles = ['HTX', 'Thành viên', 'Kiểm duyệt'] as const;
export type Role = (typeof roles)[number];

export default function Operations({
  role,
  switchRole,
}: {
  role: Role;
  switchRole: (role: Role) => void;
}) {
  const [record, dispatch] = useReducer(transition, { status: 'draft' });
  const [name, setName] = useState('Dâu tây Đà Lạt');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const pending = record.status === 'pending';
  const queued = record.status === 'queued';
  const editable = record.status === 'draft' || record.status === 'returned';
  const next = pending ? 'Thành viên' : queued ? 'Kiểm duyệt' : 'HTX';

  return (
    <section className="panel">
      <h1>
        {role === 'HTX'
          ? 'Nhập hộ sản phẩm'
          : role === 'Thành viên'
            ? 'Xác nhận sản phẩm'
            : 'Hàng chờ duyệt'}
      </h1>
      <p>HTX Đồi Nắng · Thành viên An · Dữ liệu giả lập</p>
      <h2>{record.title}</h2>
      <p role="status">
        {
          {
            draft: 'Chưa gửi hồ sơ',
            pending: 'Chờ thành viên xác nhận',
            queued: 'Đang chờ duyệt',
            returned: 'Cần bổ sung',
            approved: 'Đã duyệt',
          }[record.status]
        }
      </p>
      {record.reason && <p className="warning">Lý do yêu cầu bổ sung · {record.reason}</p>}
      {role === 'HTX' && editable && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return setError('Vui lòng nhập tên sản phẩm.');
            dispatch({ type: 'submit', title: name });
            setError('');
          }}
        >
          <label>
            Tên sản phẩm
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'operation-error' : undefined}
              required
            />
          </label>
          <button className="primary">Gửi thành viên xác nhận</button>
        </form>
      )}
      {role === 'Thành viên' && pending && (
        <button className="primary" onClick={() => dispatch({ type: 'confirm' })}>
          Xác nhận và gửi duyệt
        </button>
      )}
      {role === 'Kiểm duyệt' && queued && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) return setError('Nhập lý do để HTX biết cần bổ sung gì.');
            dispatch({ type: 'return', reason });
            setReason('');
            setError('');
          }}
        >
          <label>
            Lý do yêu cầu bổ sung
            <input
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'operation-error' : undefined}
              required
            />
          </label>
          <button className="primary">Yêu cầu bổ sung</button>
          <button
            type="button"
            onClick={() => {
              dispatch({ type: 'approve' });
              setError('');
            }}
          >
            Duyệt sản phẩm
          </button>
        </form>
      )}
      {error && role === next && (
        <p role="alert" id="operation-error">
          {error}
        </p>
      )}
      {role !== next && record.status !== 'approved' && (
        <button className="primary" onClick={() => switchRole(next)}>
          Chuyển sang {next}
        </button>
      )}
    </section>
  );
}
