import { Modal, Button } from './Primitives.jsx';
import { FiAlertTriangle } from 'react-icons/fi';

export function ConfirmDelete({ open, title = 'Confirm Delete', message, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} width={400} zIndex={70}>
      <div className="px-5 pt-5 pb-3">
        <h3 className="text-[15px] font-semibold text-ox-bright">{title}</h3>
      </div>
      <div className="ox-divider" />
      <div className="px-5 py-4 text-[13px] text-ox-subtle leading-relaxed">{message}</div>
      <div className="ox-divider" />
      <div className="px-5 py-3.5 flex justify-end gap-2.5">
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm}>Delete</Button>
      </div>
    </Modal>
  );
}

export function NoticeAlert({ open, message, onClose }) {
  return (
    <Modal open={open} onClose={onClose} width={400} zIndex={100}>
      <div className="px-5 pt-5 pb-3 flex items-center gap-2.5">
        <FiAlertTriangle className="w-4 h-4 text-amber-400" />
        <h3 className="text-[15px] font-semibold text-ox-bright">Notice</h3>
      </div>
      <div className="ox-divider" />
      <div className="px-5 py-4 text-[13px] text-ox-subtle leading-relaxed">{message}</div>
      <div className="ox-divider" />
      <div className="px-5 py-3.5 flex justify-end">
        <Button variant="primary" onClick={onClose}>OK</Button>
      </div>
    </Modal>
  );
}
