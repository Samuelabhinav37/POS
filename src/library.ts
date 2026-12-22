import type { Item, Option } from './db'
import rows from './library.json'

const pick = (name: string, usual: string, ...choices: [string, number?][]): Option => ({ name, usual, choices: choices.map(([n, price = 0]) => ({ name: n, price })) })
const many = (name: string, ...choices: [string, number][]): Option => ({ name, multi: true, choices: choices.map(([n, price]) => ({ name: n, price })) })

// Ready-made choices, in the order an item is made. Prices in cents, added to the item.
export const SETS: Record<string, Option> = {
  Size: pick('Size', 'Regular', ['Small'], ['Regular'], ['Large', 80]),
  Milk: pick('Milk', 'Whole', ['Whole'], ['Oat'], ['Almond'], ['Soy']),
  Ice: pick('Ice', 'Normal ice', ['Normal ice'], ['Less ice'], ['No ice']),
  Sugar: pick('Sugar', 'Normal sugar', ['Normal sugar'], ['Less sugar'], ['No sugar']),
  Extras: many('Extras', ['Extra shot', 80], ['Vanilla', 60]),
  Warmed: pick('Warmed', 'As it is', ['As it is'], ['Warmed']),
  Spread: pick('Spread', 'No spread', ['No spread'], ['Butter', 50], ['Cream cheese', 150]),
  Egg: pick('Egg', 'No egg', ['No egg'], ['Fried egg', 200], ['Poached egg', 200]),
  Sauce: pick('Sauce', 'Buffalo', ['Buffalo'], ['Barbecue'], ['Plain']),
  Cooked: pick('Cooked', 'Medium', ['Rare'], ['Medium'], ['Well done']),
  'Pizza size': pick('Pizza size', '10 inch', ['10 inch'], ['12 inch', 300], ['14 inch', 600]),
  Crust: pick('Crust', 'Classic', ['Classic'], ['Thin'], ['Stuffed', 300]),
  'Stuffed with': { ...pick('Stuffed with', 'Mozzarella', ['Mozzarella'], ['Garlic butter'], ['Jalapeño']), when: 'Stuffed' },
  Toppings: { ...many('Toppings', ['Pepperoni', 200], ['Mushrooms', 200], ['Onions', 200], ['Peppers', 200], ['Sausage', 200], ['Olives', 200], ['Extra cheese', 200]), halves: true },
  Filling: pick('Filling', 'Chicken', ['Chicken'], ['Beef'], ['Pork'], ['Vegetables']),
  Heat: pick('Heat', 'Mild', ['Mild'], ['Medium'], ['Hot']),
  Side: pick('Side', 'Fries', ['Fries'], ['Salad'], ['Sweet potato fries', 150]),
}
// Food names of the nine allergens US law asks packaged food to declare
export const ALLERGENS = ['Milk', 'Eggs', 'Wheat', 'Soy', 'Peanuts', 'Tree nuts', 'Sesame', 'Fish', 'Shellfish']

type Row = { name: string; cat: string; group: string; price: number; ingredients?: string; choices?: string[]; allergens?: string[]; cal?: number }
// Written by tools/library.py: typical calories from USDA FoodData Central
export const LIBRARY: Row[] = rows
export const slug = (name: string) => name.toLowerCase().replace(/ /g, '-')

export const fromLibrary = (r: Row): Omit<Item, 'id' | 'sort'> => ({
  name: r.name, price: r.price, group: r.group, options: r.choices?.map((c) => SETS[c]),
  cal: r.cal, ingredients: r.ingredients, allergens: r.ingredients ? r.allergens ?? [] : undefined, typical: r.ingredients ? true : undefined,
})
