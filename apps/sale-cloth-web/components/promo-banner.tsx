export function PromoBanner({ text, href }: { text: string; href?: string }) {
  const content = href ? <a href={href}>{text}</a> : text;
  return (
    <div
      role="note"
      style={{ background: "#fde68a", color: "#78350f", padding: 12, textAlign: "center" }}
    >
      {content}
    </div>
  );
}
