export async function load({ fetch }) {
  const backendUrl = process.env.INTERNAL_API_URL || "http://backend:3001";
  try {
    const res = await fetch(`${backendUrl}/api/products`);
    if (res.ok) {
      const products = await res.json();
      return {
        featuredProducts: products.slice(0, 8),
      };
    }
  } catch (err) {
    console.warn("Could not fetch featured products", err);
  }
  return { featuredProducts: [] };
}
