import { formatDate } from "@/lib/format";
import type { ReviewReply } from "@/lib/reviews";

export default function ReviewReplyBox({ reply }: { reply?: ReviewReply | null }) {
  if (!reply) return null;
  return (
    <div className="mt-3 ml-4 pl-4 border-l-2 border-primary/30 text-sm">
      <p className="font-semibold text-on-surface">
        Công ty trả lời{" "}
        <span className="font-normal text-on-surface-variant">
          {formatDate(`${reply.created_at}Z`)}
        </span>
      </p>
      <p className="mt-1 text-on-surface-variant whitespace-pre-line break-words">
        {reply.content}
      </p>
    </div>
  );
}
