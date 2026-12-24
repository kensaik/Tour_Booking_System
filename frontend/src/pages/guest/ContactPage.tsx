import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle } from "lucide-react";
import { PublicService } from "@/services/public.service";
import { useAuthStore } from "@/stores/authStore";

const FIELD_CLASS =
  "w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary outline-none";

export default function ContactPage() {
  const user = useAuthStore((state) => state.user);
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const nameValue = name ?? user?.full_name ?? "";
  const emailValue = email ?? user?.email ?? "";

  const sendMessage = useMutation({
    mutationFn: () =>
      PublicService.sendContactMessage({ name: nameValue, email: emailValue, message }),
    onSuccess: () => setMessage(""),
  });

  const apiError = sendMessage.error as {
    response?: { status?: number; data?: { message?: string } };
  } | null;
  const errorMessage =
    apiError?.response?.status === 429
      ? "Bạn gửi hơi nhanh. Vui lòng chờ một phút rồi thử lại."
      : apiError?.response?.data?.message || "Không gửi được tin nhắn. Vui lòng thử lại.";

  return (
    <div className="min-h-screen bg-background pt-28 pb-16">
      <div className="max-w-2xl mx-auto px-4 md:px-8">
        <h1 className="text-3xl font-bold text-on-surface mb-2 text-center">Liên hệ</h1>
        <p className="text-on-surface-variant mb-8 text-center">
          Để lại câu hỏi, chúng tôi sẽ trả lời qua email. Nếu hỏi về đơn đã đặt, hãy ghi kèm mã đặt
          tour.
        </p>

        <div className="bg-surface p-8 rounded-xl shadow-sm border border-outline-variant">
          {sendMessage.isSuccess ? (
            <div className="text-center py-6" role="status">
              <CheckCircle className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-on-surface mb-2">Đã gửi tin nhắn</h2>
              <p className="text-on-surface-variant mb-6">Chúng tôi sẽ trả lời tới {emailValue}.</p>
              <button
                onClick={() => sendMessage.reset()}
                className="text-primary font-medium hover:underline"
              >
                Gửi tin nhắn khác
              </button>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage.mutate();
              }}
            >
              {sendMessage.isError && (
                <p
                  role="alert"
                  className="bg-error-container text-on-error-container p-3 rounded-lg text-sm"
                >
                  {errorMessage}
                </p>
              )}
              <div>
                <label htmlFor="contact-name" className="block text-sm font-medium mb-1">
                  Họ tên
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={nameValue}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={150}
                  className={FIELD_CLASS}
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium mb-1">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={emailValue}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={120}
                  className={FIELD_CLASS}
                />
              </div>
              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium mb-1">
                  Nội dung
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  maxLength={2000}
                  className={FIELD_CLASS}
                />
              </div>
              <button
                type="submit"
                disabled={sendMessage.isPending}
                className="w-full bg-primary text-white font-medium py-3 rounded-lg hover:bg-primary-container transition-colors disabled:opacity-50"
              >
                {sendMessage.isPending ? "Đang gửi..." : "Gửi tin nhắn"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
