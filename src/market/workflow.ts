type Submission = {
  status: 'draft' | 'pending' | 'queued' | 'returned' | 'approved';
  title?: string;
  reason?: string;
};
type Action =
  | { type: 'submit'; title: string }
  | { type: 'confirm' | 'approve' }
  | { type: 'return'; reason: string };

export function transition(state: Submission, action: Action): Submission {
  switch (action.type) {
    case 'submit':
      if (!['draft', 'returned'].includes(state.status) || !action.title.trim()) return state;
      return { status: 'pending', title: action.title.trim() };
    case 'confirm':
      return state.status === 'pending' ? { ...state, status: 'queued' } : state;
    case 'return':
      if (state.status !== 'queued' || !action.reason.trim()) return state;
      return { ...state, status: 'returned', reason: action.reason.trim() };
    case 'approve':
      return state.status === 'queued' ? { ...state, status: 'approved' } : state;
  }
}
