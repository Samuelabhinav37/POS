import { expect, test } from 'vitest'
import { cleanCode, toProduct } from './barcode'

test('every spelling of one barcode becomes the same number', () => {
  expect(['028400516464', '0028400516464', '00028400516464'].map(cleanCode)).toEqual(Array(3).fill('0028400516464'))
  expect(cleanCode('04252614')).toBe('0042100005264') // UPC-E on a small pack = UPC-A 042100005264
  expect(cleanCode('96385074')).toBe('96385074') // EAN-8 stays as it is
})
test('misread or unfinished numbers are refused', () => {
  expect(['028400516465', '0284005164', '', 'abc', '96385075'].map(cleanCode)).toEqual([null, null, null, null, null])
})
test('product details: brand once, only known allergens, nothing odd let through', () => {
  expect(toProduct({ brands: 'Doritos, Build Bold', product_name: 'Nacho Cheese', quantity: '9.25 oz', nutriments: { 'energy-kcal_serving': 150.4 }, ingredients_text: 'Corn, _milk_', allergens_tags: ['en:milk', 'en:soybeans', 'en:odd'], image_front_small_url: 'https://evil.example/x.jpg' }))
    .toEqual({ name: 'Doritos Nacho Cheese', size: '9.25 oz', cal: 150, ingredients: 'Corn, milk', allergens: ['Milk', 'Soy'], group: 'Snacks', image: undefined })
  expect(toProduct({ brands: 'CLIF', product_name: 'CLIF ENERGY BAR', nutriments: { 'energy-kcal_serving': 'x' }, categories_tags: ['en:beverages'] })).toMatchObject({ name: 'Clif energy bar', cal: undefined, group: 'Cold drinks' })
  const image = 'https://images.openfoodfacts.org/images/products/002/840/051/6464/front_en.62.200.jpg'
  expect(toProduct({ product_name: 'x', image_front_small_url: image })!.image).toBe(image)
  expect(toProduct({})).toBeNull()
})
