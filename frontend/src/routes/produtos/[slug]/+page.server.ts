import { error } from "@sveltejs/kit";

export async function load({ fetch, params }) {
  const backendUrl = process.env.INTERNAL_API_URL || "http://backend:3001";
  try {
    const res = await fetch(`${backendUrl}/api/products/${params.slug}`);
    if (!res.ok) {
      throw error(404, "Produto não encontrado");
    }
    const product = await res.json();
    return { product };
  } catch (err: any) {
    if (err?.status) throw err;
    throw error(404, "Produto não encontrado");
  }
}
