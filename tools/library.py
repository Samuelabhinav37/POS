"""Builds src/library.json: ready-made items with typical calories from USDA FoodData Central (public domain).
Usage: python -I tools/library.py FoodData_Central_survey_food_json_2024-10-31.zip   (fdc.nal.usda.gov, Download Data, FNDDS)
Line: name | price in cents | USDA food | USDA portion | choices | allergens | ingredients
Portion "12x1 fl oz" multiplies. "-" as the USDA food means no honest match, so no calories.
Prices, ingredients and allergens are typical starting points written here; the shop checks them."""
import json, pathlib, sys, zipfile

SPEC = """
# Coffee > Coffee
Espresso | 300 | Coffee, espresso | 1 espresso cup | Extras | | Espresso
Americano | 350 | Coffee, brewed | 1 medium | Size, Extras | | Espresso, water
Drip coffee | 300 | Coffee, brewed | 1 medium | Size | | Coffee, water
Macchiato | 375 | Coffee, macchiato | 1 espresso cup | Milk, Extras | Milk | Espresso, whole milk
Flat white | 450 | Coffee, Latte | 1 small | Size, Milk, Extras | Milk | Espresso, whole milk
Cappuccino | 420 | Coffee, Cappuccino | 1 medium | Size, Milk, Extras | Milk | Espresso, whole milk
Latte | 475 | Coffee, Latte | 1 medium | Size, Milk, Extras | Milk | Espresso, whole milk
Vanilla latte | 525 | Coffee, Latte, flavored | 1 medium | Size, Milk, Extras | Milk | Espresso, whole milk, vanilla syrup
Iced latte | 500 | Coffee, Iced Latte | 1 medium | Size, Milk, Ice, Extras | Milk | Espresso, whole milk, ice
Cold brew | 480 | Coffee, brewed | 1 medium | Size, Ice, Extras | | Coffee, water, ice
Frozen coffee | 595 | Frozen coffee drink, with whipped cream | 1 medium | Size, Milk | Milk | Coffee, whole milk, sugar, ice, whipped cream
# Tea > Tea
Black tea | 325 | Tea, hot, leaf, black | 1 medium | Size, Milk | | Black tea, water
Green tea | 325 | Tea, hot, leaf, green | 1 medium | Size | | Green tea, water
Chamomile tea | 325 | Tea, hot, chamomile | 1 medium | Size | | Chamomile, water
Chai latte | 495 | - | | Size, Milk | Milk | Black tea, whole milk, sugar, spices
Matcha latte | 520 | - | | Size, Milk, Ice | Milk | Matcha, whole milk, sugar
Bubble tea | 595 | Tea, bubble | 1 item | Ice, Sugar | Milk | Tea, milk, sugar, tapioca pearls
# Cold drinks > Cold drinks
Lemonade | 390 | Lemonade, fruit juice drink | 12x1 fl oz (no ice) | Size, Ice, Sugar | | Water, lemon juice, sugar
Iced tea | 325 | Tea, iced, brewed, black, unsweetened | 12x1 fl oz (no ice) | Size, Ice | | Black tea, water, ice
Sweet iced tea | 325 | Tea, iced, brewed, black, pre-sweetened with sugar | 1 medium drink | Size, Ice, Sugar | | Black tea, water, sugar, ice
Orange juice | 450 | Orange juice, 100%, freshly squeezed | 12x1 fl oz (no ice) | Size, Ice | | Oranges
Fruit smoothie | 695 | Fruit smoothie, with whole fruit and dairy | 1 small | Size | Milk | Fruit, yogurt, milk
Milkshake | 695 | Milk shake, home recipe, flavors other than chocolate | 1 milkshake | | Milk | Ice cream, milk
Chocolate milkshake | 695 | Milk shake, home recipe, chocolate | 1 milkshake | | Milk | Ice cream, milk, chocolate syrup
Hot chocolate | 450 | Hot chocolate / cocoa, with whipped cream | 1 cup | Size, Milk | Milk | Whole milk, cocoa, sugar, whipped cream
Soda | 300 | Soft drink, cola | 1 can (12 | Ice | | Carbonated water, sugar, flavoring
Diet soda | 300 | Soft drink, cola, diet | 1 can (12 | Ice | | Carbonated water, sweetener, flavoring
Ginger ale | 300 | Soft drink, ginger ale | 1 can (12 | Ice | | Carbonated water, sugar, flavoring
Sparkling water | 300 | Water, carbonated, plain | 1 can (12 | Ice | | Carbonated water
# Muffins > Bakery
Blueberry muffin | 375 | Muffin, fruit | 1 medium | Warmed | Milk, Eggs, Wheat | Wheat flour, sugar, blueberries, eggs, vegetable oil, milk, baking powder, salt
Chocolate chip muffin | 375 | Muffin, chocolate chip | 1 medium | Warmed | Milk, Eggs, Wheat, Soy | Wheat flour, sugar, chocolate chips, eggs, vegetable oil, milk, baking powder, salt
Double chocolate muffin | 395 | Muffin, chocolate | 1 medium | Warmed | Milk, Eggs, Wheat, Soy | Wheat flour, sugar, cocoa, chocolate chips, eggs, vegetable oil, milk, baking powder, salt
Banana nut muffin | 395 | Muffin, NFS | 1 medium | Warmed | Milk, Eggs, Wheat, Tree nuts | Wheat flour, bananas, sugar, walnuts, eggs, vegetable oil, milk, baking powder, salt
Lemon poppy seed muffin | 375 | Muffin, NFS | 1 medium | Warmed | Milk, Eggs, Wheat | Wheat flour, sugar, eggs, vegetable oil, milk, lemon juice, poppy seeds, baking powder, salt
Bran muffin | 350 | Muffin, wheat bran | 1 medium | Warmed | Milk, Eggs, Wheat | Wheat flour, wheat bran, sugar, eggs, vegetable oil, milk, baking powder, salt
Oatmeal muffin | 350 | Muffin, oatmeal | 1 medium | Warmed | Milk, Eggs, Wheat | Wheat flour, oats, sugar, eggs, vegetable oil, milk, baking powder, salt
Whole wheat muffin | 350 | Muffin, whole wheat | 1 medium | Warmed | Milk, Eggs, Wheat | Whole wheat flour, sugar, eggs, vegetable oil, milk, baking powder, salt
Mini muffin | 150 | Muffin, NFS | 1 miniature | | Milk, Eggs, Wheat | Wheat flour, sugar, eggs, vegetable oil, milk, baking powder, salt
English muffin | 275 | Muffin, English | 1 muffin | Warmed, Spread | Milk, Wheat | Wheat flour, water, yeast, milk, salt
# Bagels > Bakery
Plain bagel | 350 | Bagel | 1 regular | Warmed, Spread | Wheat | Wheat flour, water, sugar, yeast, salt
Raisin bagel | 350 | Bagel, with raisins | 1 regular | Warmed, Spread | Wheat | Wheat flour, water, raisins, sugar, yeast, salt
Whole wheat bagel | 350 | Bagel, whole wheat | 1 regular | Warmed, Spread | Wheat | Whole wheat flour, water, sugar, yeast, salt
Multigrain bagel | 375 | Bagel, multigrain | 1 regular | Warmed, Spread | Wheat | Wheat flour, mixed grains, water, sugar, yeast, salt
Pumpernickel bagel | 375 | Bagel, pumpernickel | 1 regular | Warmed, Spread | Wheat | Wheat flour, rye flour, water, molasses, yeast, salt
Sesame bagel | 350 | Bagel | 1 regular | Warmed, Spread | Wheat, Sesame | Wheat flour, water, sesame seeds, sugar, yeast, salt
# Pastries > Bakery
Croissant | 380 | Croissant | 1 large croissant | Warmed | Milk, Eggs, Wheat | Wheat flour, butter, milk, sugar, yeast, eggs, salt
Chocolate croissant | 425 | Croissant, chocolate | 1 croissant | Warmed | Milk, Eggs, Wheat, Soy | Wheat flour, butter, chocolate, milk, sugar, yeast, eggs, salt
Cheese croissant | 425 | Croissant, cheese | 1 croissant | Warmed | Milk, Eggs, Wheat | Wheat flour, butter, cheese, milk, sugar, yeast, eggs, salt
Cheese danish | 425 | Danish pastry, with cheese | 1 medium | Warmed | Milk, Eggs, Wheat | Wheat flour, butter, cream cheese, sugar, eggs, milk, yeast, salt
Fruit danish | 425 | Danish pastry, with fruit | 1 medium | Warmed | Milk, Eggs, Wheat | Wheat flour, butter, fruit, sugar, eggs, milk, yeast, salt
Cinnamon roll | 450 | Roll, sweet, cinnamon bun, no frosting | 1 large | Warmed | Milk, Eggs, Wheat | Wheat flour, sugar, butter, milk, eggs, cinnamon, yeast, salt
Scone | 350 | Scone | 1 regular | Warmed, Spread | Milk, Eggs, Wheat | Wheat flour, butter, milk, sugar, eggs, baking powder, salt
Fruit turnover | 395 | Turnover, fruit | 1 item | Warmed | Milk, Wheat | Wheat flour, butter, fruit, sugar, salt
Apple strudel | 450 | Strudel, apple | 1 piece | Warmed | Milk, Eggs, Wheat | Wheat flour, apples, butter, sugar, eggs, cinnamon
Eclair | 425 | Cream puff, eclair, custard or cream filled, iced | 1 eclair (5" | | Milk, Eggs, Wheat, Soy | Wheat flour, eggs, milk, butter, sugar, chocolate
# Cookies and doughnuts > Bakery
Chocolate chip cookie | 275 | Cookie, chocolate chip, made from home recipe or purchased at a bakery | 1 large | Warmed | Milk, Eggs, Wheat, Soy | Wheat flour, butter, sugar, chocolate chips, eggs, baking soda, salt
Oatmeal raisin cookie | 275 | Cookie, oatmeal, with raisins | 1 large | Warmed | Milk, Eggs, Wheat | Oats, wheat flour, butter, sugar, raisins, eggs, baking soda, salt
Peanut butter cookie | 275 | Cookie, peanut butter | 1 large | Warmed | Milk, Eggs, Wheat, Peanuts | Wheat flour, peanut butter, butter, sugar, eggs, baking soda, salt
Shortbread cookie | 250 | Cookie, shortbread | 1 large | | Milk, Wheat | Wheat flour, butter, sugar, salt
Ginger cookie | 250 | Cookie, gingersnaps | 1 large | | Milk, Eggs, Wheat | Wheat flour, sugar, butter, molasses, eggs, ginger, baking soda, salt
Brownie | 375 | Cookie, brownie, without icing | 1 large | Warmed | Milk, Eggs, Wheat, Soy | Sugar, butter, wheat flour, eggs, cocoa, chocolate, salt
Glazed doughnut | 225 | Doughnut, yeast type | 1 doughnut | | Milk, Eggs, Wheat, Soy | Wheat flour, sugar, vegetable oil, milk, eggs, yeast, salt
Chocolate doughnut | 250 | Doughnut, chocolate, with chocolate icing | 1 doughnut | | Milk, Eggs, Wheat, Soy | Wheat flour, sugar, cocoa, vegetable oil, milk, eggs, baking powder, salt
Jelly doughnut | 275 | Doughnut, jelly | 1 doughnut | | Milk, Eggs, Wheat, Soy | Wheat flour, jelly, sugar, vegetable oil, milk, eggs, yeast, salt
Custard doughnut | 295 | Doughnut, custard-filled | 1 doughnut | | Milk, Eggs, Wheat, Soy | Wheat flour, custard, sugar, vegetable oil, milk, eggs, yeast, salt
# Cakes and pies > Bakery
Banana bread | 400 | Bread, fruit | 1 slice | Warmed | Milk, Eggs, Wheat | Bananas, wheat flour, sugar, butter, eggs, baking soda, salt
Pumpkin bread | 375 | Bread, pumpkin | 1 slice | Warmed | Milk, Eggs, Wheat | Pumpkin, wheat flour, sugar, vegetable oil, eggs, baking soda, spices, salt
Zucchini bread | 375 | Bread, zucchini | 1 slice | Warmed | Eggs, Wheat | Zucchini, wheat flour, sugar, vegetable oil, eggs, baking soda, salt
Cheesecake | 750 | Cheesecake, plain | 1 piece | | Milk, Eggs, Wheat | Cream cheese, sugar, eggs, butter, graham crackers
Chocolate cheesecake | 750 | Cheesecake, chocolate | 1 piece | | Milk, Eggs, Wheat, Soy | Cream cheese, sugar, eggs, chocolate, butter, graham crackers
Apple pie | 525 | Pie, apple | 1 regular slice | Warmed | Milk, Wheat | Apples, wheat flour, butter, sugar, cinnamon, salt
Cherry pie | 525 | Pie, cherry | 1 regular slice | Warmed | Milk, Wheat | Cherries, wheat flour, butter, sugar, salt
Key lime pie | 575 | Pie, key lime | 1 slice | | Milk, Eggs, Wheat | Condensed milk, lime juice, eggs, graham crackers, butter
Pumpkin pie | 525 | Pie, pumpkin | 1 regular slice | | Milk, Eggs, Wheat | Pumpkin, milk, sugar, eggs, wheat flour, butter, spices
Lemon meringue pie | 575 | Pie, lemon meringue | 1 slice | | Milk, Eggs, Wheat | Lemon juice, sugar, eggs, wheat flour, butter, cornstarch
# Breakfast > Food
Avocado toast | 950 | - | | Egg | Wheat | Bread, avocado, lemon juice, olive oil, salt
Bacon and egg sandwich | 795 | Egg sandwich on white bread, with meat | 1 regular | | Eggs, Wheat, Milk | Bread, eggs, bacon, butter
Egg and cheese sandwich | 695 | Egg sandwich on white bread, with cheese | 1 regular | | Milk, Eggs, Wheat | Bread, eggs, cheese, butter
Ham and egg croissant | 850 | Egg sandwich on croissant, with ham | 1 regular | Warmed | Milk, Eggs, Wheat | Croissant, eggs, ham
Pancakes | 950 | Pancakes, plain, fast food / restaurant | 3x1 medium pancake | | Milk, Eggs, Wheat | Wheat flour, milk, eggs, butter, sugar, baking powder, syrup
Belgian waffle | 950 | Waffle, plain, fast food / restaurant | 1 thick | | Milk, Eggs, Wheat | Wheat flour, milk, eggs, butter, sugar, baking powder
French toast | 995 | French toast, fast food / restaurant | 2x1 slice | | Milk, Eggs, Wheat | Bread, eggs, milk, sugar, butter, cinnamon
Breakfast burrito | 995 | Egg burrito | 1 item | | Milk, Eggs, Wheat | Flour tortilla, eggs, cheese, potatoes, salsa
Fruit salad | 595 | Fruit salad, fresh or raw, including citrus fruits, no dressing | 1 cup | | | Mixed fruit
# Sandwiches > Food
Club sandwich | 1190 | Club sandwich or sub, restaurant | 1 regular | Side | Milk, Eggs, Wheat | Bread, turkey, bacon, lettuce, tomato, mayonnaise
BLT | 950 | Bacon, lettuce, tomato sandwich on white | 1 sandwich | Side | Eggs, Wheat | Bread, bacon, lettuce, tomato, mayonnaise
Grilled cheese | 850 | Grilled cheese sandwich, cheddar cheese, on white bread | 1 sandwich | Side | Milk, Wheat | Bread, cheddar cheese, butter
Tuna sandwich | 950 | Tuna salad sandwich on white | 1 regular | Side | Eggs, Wheat, Fish | Bread, tuna, mayonnaise, celery
Turkey and cheese sandwich | 995 | Turkey sandwich or sub, with cheese, restaurant | 1 regular | Side | Milk, Eggs, Wheat | Bread, turkey, cheese, lettuce, mayonnaise
Ham and cheese sandwich | 950 | Ham sandwich or sub, with cheese, restaurant | 1 regular | Side | Milk, Eggs, Wheat | Bread, ham, cheese, lettuce, mayonnaise
Chicken salad sandwich | 995 | Chicken salad sandwich on white | 1 regular | Side | Eggs, Wheat | Bread, chicken, mayonnaise, celery
Egg salad sandwich | 850 | Egg salad sandwich on white | 1 regular | Side | Eggs, Wheat | Bread, eggs, mayonnaise
Reuben | 1295 | Reuben sandwich | 1 sandwich | Side | Milk, Eggs, Wheat, Fish | Rye bread, corned beef, Swiss cheese, sauerkraut, dressing
Vegetable wrap | 950 | Vegetable sandwich wrap | 1 sandwich | Side | Wheat | Flour tortilla, mixed vegetables, dressing
# Starters > Starters
Soup of the day | 650 | - | | | | Changes daily
Tomato soup | 650 | Soup, tomato | 1 cup | | | Tomatoes, onion, stock
Chicken noodle soup | 695 | Soup, chicken noodle | 1 cup | | Eggs, Wheat | Chicken stock, chicken, egg noodles, carrots, celery, onion
Garlic bread | 500 | - | | | Milk, Wheat | Bread, butter, garlic, parsley
Caesar salad | 995 | - | | | Milk, Eggs, Wheat, Fish | Romaine, parmesan, croutons, Caesar dressing
Chicken wings | 1295 | Chicken wing, grilled with sauce | 6x1 wing | Sauce | Milk | Chicken wings, vegetable oil, hot sauce, butter
Nachos | 1195 | Nachos, NFS | 1 | | Milk | Corn chips, cheese, beans, salsa, sour cream
Mozzarella sticks | 895 | Mozzarella sticks, breaded, baked, or fried | 5x1 piece | | Milk, Eggs, Wheat | Mozzarella, breadcrumbs, eggs, vegetable oil
Hummus and pita | 850 | - | | | Wheat, Sesame | Chickpeas, tahini, lemon juice, olive oil, pita bread
# Mains > Mains
Burger | 1450 | Hamburger, NFS | 1 | Cooked, Side | Wheat, Sesame | Beef, bun, lettuce, tomato, onion
Cheeseburger | 1550 | Cheeseburger, NFS | 1 | Cooked, Side | Milk, Wheat, Sesame | Beef, bun, cheese, lettuce, tomato, onion
Veggie burger | 1395 | Veggie burger, on bun | 1 sandwich | Side | Wheat, Soy, Sesame | Vegetable patty, bun, lettuce, tomato, onion
Fried chicken sandwich | 1395 | Chicken fillet sandwich, fried, from fast food | 1 regular | Side | Milk, Eggs, Wheat | Chicken, bun, breading, pickles, mayonnaise
Steak | 2600 | Beef, steak, NFS | 1 thick | Cooked, Side | Milk | Beef, butter, salt, pepper
Grilled salmon | 2400 | Fish, salmon, grilled | 1 small/regular fillet | Side | Fish, Milk | Salmon, butter, lemon, salt
Pasta | 1500 | Pasta with tomato-based sauce and cheese | 2x1 cup | | Milk, Wheat | Pasta, tomato sauce, parmesan
Lasagna | 1650 | Lasagna with meat, from restaurant | 1 cup | | Milk, Eggs, Wheat | Pasta, beef, tomato sauce, ricotta, mozzarella
Fish tacos | 1400 | Taco, fish | 2x1 small/regular | | Fish, Wheat, Milk | Fish, tortillas, cabbage, lime, sauce
Fish and chips | 1650 | - | | | Fish, Wheat | White fish, batter, potatoes, vegetable oil
Beef burrito | 1350 | Burrito, beef, with beans and rice, cheese | 1 large | | Milk, Wheat | Flour tortilla, beef, beans, rice, cheese
Chicken curry with rice | 1550 | Chicken curry with rice | 2x1 cup | | | Chicken, rice, onion, tomato, spices
Cheese pizza | 1500 | - | | | Milk, Wheat | Pizza dough, tomato sauce, mozzarella
Pepperoni pizza | 1700 | - | | | Milk, Wheat | Pizza dough, tomato sauce, mozzarella, pepperoni
# Sides > Sides
French fries | 550 | Potato, french fries, restaurant | 1 medium fast food order | | | Potatoes, vegetable oil, salt
Sweet potato fries | 650 | - | | | | Sweet potatoes, vegetable oil, salt
Onion rings | 650 | Fried onion rings | 1 fast food order | | Milk, Wheat | Onions, wheat flour, milk, vegetable oil, salt
Side salad | 550 | - | | | | Lettuce, tomato, cucumber, dressing
Mashed potatoes | 550 | Potato, mashed, from restaurant | 1 cup | | Milk | Potatoes, butter, milk, salt
Coleslaw | 450 | Coleslaw, fast food / restaurant | 1 single | | Eggs | Cabbage, carrots, mayonnaise
# Desserts > Desserts
Ice cream | 500 | Ice cream, vanilla | 1 small ice cream cup | | Milk | Milk, cream, sugar, vanilla
Chocolate ice cream | 500 | Ice cream, chocolate | 1 small ice cream cup | | Milk | Milk, cream, sugar, cocoa
Tiramisu | 850 | Tiramisu | 1 piece | | Milk, Eggs, Wheat | Mascarpone, ladyfingers, eggs, coffee, sugar, cocoa
# Beer and wine > Drinks
Beer | 700 | Beer | 1 can | | Wheat | Water, barley, hops, yeast
House wine | 900 | Wine, red | 5x1 fl oz | | | Grapes, sulfites
"""
with zipfile.ZipFile(sys.argv[1]) as z:
    foods = {' '.join(f['description'].split()): f for f in json.loads(z.read('surveyDownload.json'))['SurveyFoods']}
out, bad, cat, group = [], [], '', ''
for line in SPEC.strip().splitlines():
    if line.startswith('#'):
        cat, group = line[2:].split(' > ')
        continue
    name, price, food, portion, choices, allergens, ingredients = [x.strip() for x in line.split('|')]
    row = dict(name=name, cat=cat, group=group, price=int(price), ingredients=ingredients)
    if choices: row['choices'] = choices.split(', ')
    if allergens: row['allergens'] = allergens.split(', ')
    if food != '-':
        f = foods.get(food)
        many, _, want = portion.partition('x') if portion[:1].isdigit() and 'x' in portion[:3] else ('1', '', portion)
        p = next((p for p in f['foodPortions'] if (p.get('portionDescription') or '').startswith(want)), None) if f else None
        if not p:
            bad.append((name, food, [p['portionDescription'] for p in f['foodPortions']] if f else [d for d in foods if d.lower().startswith(food.lower().split(',')[0])][:25]))
            continue
        kcal = next(n['amount'] for n in f['foodNutrients'] if n['nutrient']['number'] == '208')
        if '-v' in sys.argv: print(name, '=', many, 'x', p['portionDescription'], 'of', food)
        row['cal'] = round(kcal * p['gramWeight'] / 100 * int(many))
        row['usda'] = f['fdcId']
    out.append(row)
for b in bad: print('NOT FOUND', *b, sep='\n   ')
if bad: sys.exit(1)
assert len({r['name'] for r in out}) == len(out), 'duplicate name'
path = pathlib.Path(__file__).parent.parent / 'src' / 'library.json'
path.write_text('[\n' + ',\n'.join(json.dumps(r) for r in out) + '\n]\n', encoding='utf8')
print(len(out), 'items,', sum('cal' in r for r in out), 'with calories,', path.stat().st_size, 'bytes')
