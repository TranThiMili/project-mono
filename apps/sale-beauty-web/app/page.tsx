import { Header, ProductCard, type Product } from "@repo/ui";

const products: Product[] = [
  { id: "1", name: "Son môi matte", description: "Màu đỏ cherry", price: 259000 },
  { id: "2", name: "Kem chống nắng", description: "SPF50+", price: 329000 },
  { id: "3", name: "Sữa rửa mặt", description: "Dịu nhẹ", price: 149000 },
];

export default function Home() {
  return (
    <>
      <Header title="Sale Beauty" tagline="Mỹ phẩm chính hãng, ưu đãi mỗi ngày" color="#9d174d" />
      <main style={{ display: "flex", gap: 16, padding: 24, flexWrap: "wrap" }}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </main>
    </>
  );
}
