import { Modal, Button } from './Primitives.jsx';
import { FiAlertTriangle, FiTrash2 } from 'react-icons/fi';

export function ConfirmDelete({ open, title = 'Confirm Delete', message, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} width={400} zIndex={70}>
      <div className="px-5 py-3.5 flex items-center gap-2.5 border-b border-[#2c2e33] bg-[#141517] rounded-t-[12px]">
        <div className="w-9 h-9 rounded-ox bg-[#2b1d1f] border border-[#4a2a2d] flex items-center justify-center shrink-0">
          <FiTrash2 className="w-4 h-4 text-red-400" />
        </div>
        <h3 className="text-[16px] font-semibold text-ox-bright">{title}</h3>
      </div>
      <div className="px-5 py-4 text-[14px] text-ox-subtle leading-relaxed">{message}</div>
      <div className="px-5 py-3.5 flex justify-end gap-2.5 border-t border-[#2c2e33] bg-[#141517] rounded-b-[12px]">
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm}>Delete</Button>
      </div>
    </Modal>
  );
}

export function NoticeAlert({ open, message, onClose }) {
  return (
    <Modal open={open} onClose={onClose} width={400} zIndex={100}>
      <div className="px-5 py-3.5 flex items-center gap-2.5 border-b border-[#2c2e33] bg-[#141517] rounded-t-[12px]">
        <div className="w-9 h-9 rounded-ox bg-[#25262b] border border-[#373a40] flex items-center justify-center shrink-0">
          <FiAlertTriangle className="w-4 h-4 text-amber-400" />
        </div>
        <h3 className="text-[16px] font-semibold text-ox-bright">Notice</h3>
      </div>
      <div className="px-5 py-4 text-[14px] text-ox-subtle leading-relaxed">{message}</div>
      <div className="px-5 py-3.5 flex justify-end border-t border-[#2c2e33] bg-[#141517] rounded-b-[12px]">
        <Button variant="primary" onClick={onClose}>OK</Button>
      </div>
    </Modal>
  );
}
