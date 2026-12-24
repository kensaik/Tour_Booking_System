import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/AdminLayout";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import PageHeader from "@/components/ui/PageHeader";
import Toast from "@/components/ui/Toast";
import { formatDate } from "@/lib/format";
import { AdminService } from "@/services/admin.service";

interface ContactMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  is_handled: boolean;
  created_at: string;
}

export default function ContactMessagesPage() {
  const queryClient = useQueryClient();
  const [errorToast, setErrorToast] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-contact-messages"],
    queryFn: () => AdminService.getContactMessages(),
  });
  const messages: ContactMessage[] = data?.messages || [];

  const setHandled = useMutation({
    mutationFn: (item: ContactMessage) =>
      AdminService.setContactMessageHandled(item.id, !item.is_handled),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-contact-messages"] }),
    onError: () => setErrorToast(true),
  });

  return (
    <AdminLayout>
      <PageHeader title="Tin nhắn liên hệ" description="Câu hỏi khách gửi từ trang Liên hệ" />

      {isLoading ? (
        <LoadingState message="Đang tải tin nhắn..." />
      ) : error ? (
        <ErrorState message="Không tải được tin nhắn." />
      ) : messages.length === 0 ? (
        <EmptyState
          title="Chưa có tin nhắn nào"
          description="Tin nhắn mới của khách sẽ hiện ở đây."
        />
      ) : (
        <ul className="space-y-4">
          {messages.map((item) => (
            <li
              key={item.id}
              className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                <div>
                  <p className="font-semibold text-on-surface">{item.name}</p>
                  <a href={`mailto:${item.email}`} className="text-sm text-primary hover:underline">
                    {item.email}
                  </a>
                </div>
                <div className="text-right text-sm">
                  <p className="text-on-surface-variant">{formatDate(item.created_at)}</p>
                  <p className={item.is_handled ? "text-green-700" : "text-amber-700 font-medium"}>
                    {item.is_handled ? "Đã trả lời" : "Chưa trả lời"}
                  </p>
                </div>
              </div>
              <p className="text-on-surface-variant whitespace-pre-line break-words mb-4">
                {item.message}
              </p>
              <button
                onClick={() => setHandled.mutate(item)}
                disabled={setHandled.isPending}
                className="text-sm font-medium text-primary hover:underline disabled:opacity-50"
              >
                {item.is_handled ? "Đánh dấu chưa trả lời" : "Đánh dấu đã trả lời"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {errorToast && (
        <Toast
          message="Không cập nhật được tin nhắn. Hãy thử lại."
          type="error"
          onClose={() => setErrorToast(false)}
        />
      )}
    </AdminLayout>
  );
}
