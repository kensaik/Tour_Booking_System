import { CANCELLATION_FEES } from "@/lib/cancellation";

export default function CancellationPolicy() {
  return (
    <div className="text-sm">
      <table className="w-full">
        <thead>
          <tr className="text-on-surface-variant">
            <th className="text-left font-medium pb-2">Hủy trước ngày đi</th>
            <th className="text-right font-medium pb-2">Phí hủy</th>
          </tr>
        </thead>
        <tbody>
          {CANCELLATION_FEES.map((tier) => (
            <tr key={tier.percent} className="border-t border-outline-variant">
              <td className="py-1.5">{tier.when}</td>
              <td className="py-1.5 text-right font-medium">{tier.percent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-on-surface-variant mt-2">
        Phí tính trên tổng tiền tour. Đơn chưa thanh toán được hủy miễn phí trước giờ khởi hành.
      </p>
    </div>
  );
}
