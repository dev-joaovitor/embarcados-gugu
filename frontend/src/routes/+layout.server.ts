export const prerender = false;
export const ssr = true;

export async function load({ fetch }) {
  const backendUrl = process.env.INTERNAL_API_URL || "http://backend:3001";
  try {
    const res = await fetch(`${backendUrl}/api/products/categories`);
    if (res.ok) {
      const categories = await res.json();
      return { categories };
    }
  } catch (err) {
    console.warn("Could not fetch categories in layout load", err);
  }
  return { categories: [] };
}
