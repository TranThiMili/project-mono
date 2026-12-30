export function Header({
  title,
  tagline,
  color = "#111",
}: {
  title: string;
  tagline?: string;
  color?: string;
}) {
  return (
    <header style={{ padding: "24px", background: color, color: "#fff" }}>
      <h1 style={{ margin: 0, fontSize: "2em", fontWeight: 700 }}>{title}</h1>
      {tagline && <p style={{ margin: "8px 0 0" }}>{tagline}</p>}
    </header>
  );
}
