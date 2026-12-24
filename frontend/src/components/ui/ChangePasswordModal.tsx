import { useState } from "react";
import { AuthService } from "@/services/auth.service";
import Modal from "./Modal";

interface ChangePasswordModalProps {
  onClose: () => void;
  onChanged: () => void;
}

export default function ChangePasswordModal({ onClose, onChanged }: ChangePasswordModalProps) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      await AuthService.changePassword(current, next);
      onChanged();
    } catch (err) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr.response?.data?.message || "Không đổi được mật khẩu. Vui lòng thử lại.");
      setIsSaving(false);
    }
  };

  const fields = [
    {
      id: "current-password",
      label: "Mật khẩu hiện tại",
      value: current,
      onChange: setCurrent,
      autoComplete: "current-password",
    },
    {
      id: "new-password",
      label: "Mật khẩu mới",
      value: next,
      onChange: setNext,
      autoComplete: "new-password",
    },
    {
      id: "confirm-password",
      label: "Nhập lại mật khẩu mới",
      value: confirm,
      onChange: setConfirm,
      autoComplete: "new-password",
    },
  ];

  return (
    <Modal isOpen onClose={onClose} title="Đổi mật khẩu" disableBackdropClose>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            className="bg-error-container text-on-error-container p-3 rounded-lg text-sm"
          >
            {error}
          </p>
        )}
        {fields.map((field) => (
          <div key={field.id}>
            <label htmlFor={field.id} className="block text-sm font-medium mb-1">
              {field.label}
            </label>
            <input
              id={field.id}
              type="password"
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              autoComplete={field.autoComplete}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-outline-variant bg-surface outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
        ))}
        <p className="text-xs text-on-surface-variant">
          Mật khẩu mới cần ít nhất 8 ký tự, 1 chữ hoa và 1 số.
        </p>
        <button
          type="submit"
          disabled={isSaving}
          className="w-full bg-primary hover:bg-primary-container text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50"
        >
          {isSaving ? "Đang lưu..." : "Lưu mật khẩu mới"}
        </button>
      </form>
    </Modal>
  );
}
