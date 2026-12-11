import rawProducts from '../data/products.json'
import type { Product } from '../types.ts'

type RawProduct = Omit<Product, 'id'>

/**
 * "Vanilla Bean Crème Brûlée" → "vanilla-bean-creme-brulee".
 * NFD splits "é" into "e" + a combining accent, which the next replace removes.
 */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** data.json has no ids; the names are unique, so the id is the slug of the name. */
export function toProducts(raw: readonly RawProduct[]): Product[] {
  return raw.map((product) => ({ ...product, id: slugify(product.name) }))
}

// Constants built once at module load: static data, never changed at runtime.
export const products: readonly Product[] = toProducts(rawProducts)

export const productsById: ReadonlyMap<string, Product> = new Map(
  products.map((product) => [product.id, product]),
)
