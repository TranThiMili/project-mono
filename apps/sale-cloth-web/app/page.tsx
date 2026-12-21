import { Header, ProductCard, type Product } from "@repo/ui";

const products: Product[] = [
  { id: "1", name: "Áo thun basic", description: "Cotton 100%", price: 199000 },
  { id: "2", name: "Quần jeans", description: "Form slim", price: 399000 },
  { id: "3", name: "Áo khoác gió", description: "Chống nước", price: 549000 },
];

export default function Home() {
  return (
    <>
      <Header title="Sale Cloth" tagline="Thời trang giảm giá đến 50%" color="#1e3a8a" />
      <main style={{ display: "flex", gap: 16, padding: 24, flexWrap: "wrap" }}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </main>
    </>
  );
}
