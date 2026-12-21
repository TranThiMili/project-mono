export function VoucherBanner({ code, discount }: { code: string; discount: number }) {
  return (
    <div
      role="note"
      style={{ background: "#fbcfe8", color: "#831843", padding: 12, textAlign: "center" }}
    >
      Nhập mã <strong>{code}</strong> để giảm {discount}%
    </div>
  );
}
