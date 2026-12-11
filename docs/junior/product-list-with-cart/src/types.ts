export type ProductImages = {
  thumbnail: string
  mobile: string
  tablet: string
  desktop: string
}

/** A dessert as the UI uses it: the data.json entry plus an id derived from its name. */
export type Product = {
  id: string
  name: string
  category: string
  price: number
  image: ProductImages
}

/**
 * One cart line. Only the id and quantity are stored; name, price and images are looked
 * up from the products by id, so there is a single source of truth (normalized data).
 */
export type CartLine = {
  id: string
  quantity: number
}
