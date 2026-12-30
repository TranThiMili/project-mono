export type Product = {
  id: string;
  name: string;
  price: number;
  description?: string;
};

export function formatPrice(price: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <article
      aria-label={product.name}
      style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16, width: 220 }}
    >
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 8px" }}>{product.name}</h2>
      {product.description && <p style={{ margin: "0 0 8px" }}>{product.description}</p>}
      <strong>{formatPrice(product.price)}</strong>
    </article>
  );
}
