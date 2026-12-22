"""Builds src/library.json: ready-made items with typical calories from USDA FoodData Central (public domain).
Usage: python -I tools/library.py FoodData_Central_survey_food_json_2024-10-31.zip   (fdc.nal.usda.gov, Download Data, FNDDS)
Line: name | price in cents | USDA food | USDA portion | choices | allergens | ingredients
Portion "12x1 fl oz" multiplies. "-" as the USDA food means no honest match, so no calories.
Brand-name packs carry a name and price only: ingredients are read from the pack by scanning it.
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
# Pizza > Pizza
Margherita pizza | 1600 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, tomatoes, mozzarella, basil, olive oil, yeast, salt
Sausage pizza | 1750 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, tomatoes, mozzarella, pork sausage, yeast, salt
Supreme pizza | 1950 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, tomatoes, mozzarella, pepperoni, sausage, peppers, onions, yeast, salt
Veggie pizza | 1750 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, tomatoes, mozzarella, peppers, onions, mushrooms, olives, yeast, salt
Hawaiian pizza | 1750 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, tomatoes, mozzarella, ham, pineapple, yeast, salt
Meat lovers pizza | 1995 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, tomatoes, mozzarella, pepperoni, sausage, ham, bacon, yeast, salt
Barbecue chicken pizza | 1895 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, chicken, barbecue sauce, mozzarella, red onions, yeast, salt
Buffalo chicken pizza | 1895 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, chicken, buffalo sauce, mozzarella, yeast, salt
White pizza | 1750 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, ricotta, mozzarella, garlic, olive oil, yeast, salt
Mushroom pizza | 1700 | - | | Pizza size, Crust, Stuffed with, Toppings | Milk, Wheat | Wheat flour, tomatoes, mozzarella, mushrooms, yeast, salt
Slice of cheese pizza | 375 | - | | Warmed | Milk, Wheat | Wheat flour, tomatoes, mozzarella, yeast, salt
Slice of pepperoni pizza | 450 | - | | Warmed | Milk, Wheat | Wheat flour, tomatoes, mozzarella, pepperoni, yeast, salt
Calzone | 1295 | - | |  | Milk, Wheat | Wheat flour, ricotta, mozzarella, ham, tomatoes, yeast, salt
Garlic knots | 650 | - | |  | Milk, Wheat | Wheat flour, butter, garlic, parmesan, yeast, salt
# Tacos and Mexican > Mexican
Chicken taco | 425 | - | | Heat |  | Corn tortilla, chicken, onions, cilantro, salsa
Beef taco | 425 | - | | Heat |  | Corn tortilla, beef, onions, cilantro, salsa
Carnitas taco | 450 | - | | Heat |  | Corn tortilla, pork, onions, cilantro, salsa
Al pastor taco | 450 | - | | Heat |  | Corn tortilla, pork, pineapple, onions, cilantro
Shrimp taco | 525 | - | | Heat | Shellfish | Corn tortilla, shrimp, cabbage, lime, salsa
Bean taco | 395 | - | | Heat |  | Corn tortilla, black beans, onions, cilantro, salsa
Chicken burrito | 1295 | - | | Heat | Milk, Wheat | Wheat tortilla, chicken, rice, beans, cheese, salsa
Bean and cheese burrito | 1050 | - | | Heat | Milk, Wheat | Wheat tortilla, beans, rice, cheese, salsa
Quesadilla | 1095 | - | | Filling | Milk, Wheat | Wheat tortilla, cheese, onions, peppers
Enchiladas | 1450 | - | | Filling, Heat | Milk | Corn tortillas, cheese, enchilada sauce, onions
Fajitas | 1795 | - | | Filling | Wheat | Peppers, onions, wheat tortillas, spices
Taco salad | 1295 | - | | Filling | Milk, Wheat | Lettuce, wheat tortilla, beans, cheese, tomatoes, salsa
Chips and salsa | 550 | - | |  |  | Corn tortilla chips, tomatoes, onions, chili, cilantro
Guacamole and chips | 895 | - | |  |  | Avocado, corn tortilla chips, onions, lime, cilantro
Queso and chips | 795 | - | |  | Milk | Corn tortilla chips, cheese, milk, chili
Elote | 550 | - | | Heat | Milk, Eggs | Corn, mayonnaise, cheese, chili, lime
Mexican rice | 395 | - | |  |  | Rice, tomatoes, onions, garlic
Refried beans | 395 | - | |  |  | Pinto beans, vegetable oil, onions
Churros | 695 | - | |  | Milk, Eggs, Wheat | Wheat flour, sugar, eggs, milk, cinnamon, vegetable oil
# Bowls and salads > Bowls and salads
Burrito bowl | 1295 | - | | Filling, Heat | Milk | Rice, black beans, corn, cheese, salsa, lettuce
Poke bowl | 1695 | - | | Heat | Fish, Soy, Sesame | Rice, raw tuna, soy sauce, cucumber, avocado, sesame seeds
Teriyaki bowl | 1395 | - | | Filling | Soy, Wheat, Sesame | Rice, teriyaki sauce, broccoli, carrots, sesame seeds
Grain bowl | 1395 | - | |  |  | Quinoa, chickpeas, sweet potato, kale, olive oil, lemon
Mediterranean bowl | 1395 | - | | Filling | Milk, Sesame | Rice, hummus, cucumber, tomatoes, feta, olives
Acai bowl | 1195 | - | |  | Tree nuts | Acai, banana, berries, coconut, almond granola
Yogurt parfait | 750 | - | |  | Milk, Tree nuts | Yogurt, berries, almond granola, honey
Oatmeal bowl | 695 | - | |  | Milk | Oats, milk, banana, brown sugar
Cobb salad | 1495 | - | |  | Milk, Eggs | Lettuce, chicken, bacon, egg, avocado, blue cheese, tomatoes
Greek salad | 1195 | - | |  | Milk | Cucumber, tomatoes, feta, olives, red onions, olive oil
Garden salad | 895 | - | |  |  | Lettuce, tomatoes, cucumber, carrots, dressing
Chicken caesar salad | 1395 | - | |  | Milk, Eggs, Fish, Wheat | Lettuce, chicken, parmesan, croutons, caesar dressing
Kale salad | 1195 | - | |  | Milk, Tree nuts | Kale, parmesan, almonds, lemon, olive oil
Caprese salad | 1195 | - | |  | Milk | Tomatoes, mozzarella, basil, olive oil
Asian chicken salad | 1395 | - | |  | Soy, Wheat, Sesame, Peanuts | Cabbage, chicken, carrots, peanuts, sesame seeds, soy dressing
# Asian > Asian
Fried rice | 1195 | - | | Filling | Eggs, Soy, Wheat | Rice, eggs, peas, carrots, soy sauce
Lo mein | 1295 | - | | Filling | Eggs, Soy, Wheat | Wheat noodles, cabbage, carrots, soy sauce
Pad thai | 1450 | - | | Filling, Heat | Eggs, Fish, Soy, Peanuts | Rice noodles, eggs, bean sprouts, peanuts, fish sauce
Ramen | 1495 | - | | Heat | Eggs, Soy, Wheat | Wheat noodles, pork broth, pork, egg, soy sauce, scallions
Pho | 1495 | - | |  | Fish | Rice noodles, beef broth, beef, herbs, bean sprouts, fish sauce
Orange chicken | 1395 | - | |  | Eggs, Soy, Wheat | Chicken, wheat flour, eggs, orange sauce, soy sauce
General Tso's chicken | 1395 | - | | Heat | Eggs, Soy, Wheat | Chicken, wheat flour, eggs, soy sauce, chili
Beef and broccoli | 1495 | - | |  | Soy, Wheat | Beef, broccoli, soy sauce, garlic
Kung pao chicken | 1395 | - | | Heat | Soy, Wheat, Peanuts | Chicken, peanuts, peppers, soy sauce, chili
Spring rolls | 695 | - | |  | Wheat, Soy | Wheat wrappers, cabbage, carrots, vegetable oil
Dumplings | 895 | - | |  | Wheat, Soy | Wheat wrappers, pork, cabbage, ginger, soy sauce
Edamame | 595 | - | |  | Soy | Soybeans, salt
Miso soup | 450 | - | |  | Soy, Fish | Soybean paste, tofu, seaweed, fish stock
California roll | 995 | - | |  | Shellfish, Fish, Eggs, Wheat, Soy, Sesame | Rice, imitation crab, avocado, cucumber, seaweed, mayonnaise
Spicy tuna roll | 1095 | - | |  | Fish, Eggs, Soy, Sesame | Rice, raw tuna, chili mayonnaise, cucumber, seaweed
Salmon roll | 1095 | - | |  | Fish | Rice, raw salmon, seaweed
White rice | 300 | - | |  |  | Rice, water
Tikka masala with rice | 1550 | - | | Filling, Heat | Milk | Rice, tomatoes, cream, onions, spices
Samosa | 595 | - | |  | Wheat | Wheat flour, potatoes, peas, spices, vegetable oil
Naan | 395 | - | |  | Milk, Wheat | Wheat flour, yogurt, butter, yeast
# Kids > Kids
Kids burger | 795 | - | | Side | Wheat, Milk, Eggs | Beef, wheat bun
Kids cheeseburger | 850 | - | | Side | Wheat, Milk, Eggs | Beef, cheese, wheat bun
Chicken nuggets | 795 | - | | Side | Wheat | Chicken, wheat flour, vegetable oil
Chicken tenders | 895 | - | | Side | Wheat, Eggs, Milk | Chicken, wheat flour, eggs, milk, vegetable oil
Kids mac and cheese | 695 | - | |  | Milk, Wheat | Wheat pasta, cheese, milk, butter
Kids grilled cheese | 650 | - | | Side | Milk, Wheat | Wheat bread, cheese, butter
Kids pasta | 695 | - | |  | Milk, Wheat | Wheat pasta, tomatoes, parmesan
Kids pizza | 795 | - | |  | Milk, Wheat | Wheat flour, tomatoes, mozzarella
Corn dog | 595 | - | | Side | Wheat, Eggs, Milk | Beef hot dog, corn meal, wheat flour, eggs, milk
Hot dog | 595 | - | | Side | Wheat | Beef hot dog, wheat bun
Kids quesadilla | 695 | - | |  | Milk, Wheat | Wheat tortilla, cheese
Apple slices | 295 | - | |  |  | Apples
# Mains > Mains
Bacon cheeseburger | 1650 | - | | Cooked, Side | Milk, Eggs, Wheat | Beef, bacon, cheese, wheat bun, lettuce, tomatoes
Mushroom Swiss burger | 1595 | - | | Cooked, Side | Milk, Eggs, Wheat | Beef, mushrooms, Swiss cheese, wheat bun
Turkey burger | 1450 | - | | Side | Eggs, Wheat, Milk | Turkey, wheat bun, lettuce, tomatoes
Grilled chicken sandwich | 1395 | - | | Side | Eggs, Wheat, Milk | Chicken, wheat bun, lettuce, tomatoes, mayonnaise
Philly cheesesteak | 1495 | - | | Side | Milk, Wheat | Beef, cheese, onions, wheat roll
Meatball sub | 1395 | - | | Side | Milk, Eggs, Wheat | Beef, tomatoes, mozzarella, breadcrumbs, wheat roll
Italian sub | 1350 | - | | Side | Milk, Wheat | Ham, salami, provolone, lettuce, wheat roll
Pulled pork sandwich | 1395 | - | | Side | Wheat | Pork, barbecue sauce, wheat bun
Lobster roll | 2695 | - | | Side | Shellfish, Eggs, Wheat, Milk | Lobster, mayonnaise, butter, wheat roll
Mac and cheese | 1295 | - | |  | Milk, Wheat | Wheat pasta, cheese, milk, butter
Spaghetti and meatballs | 1650 | - | |  | Milk, Eggs, Wheat | Wheat pasta, beef, tomatoes, breadcrumbs, eggs, parmesan
Fettuccine Alfredo | 1595 | - | |  | Milk, Eggs, Wheat | Wheat pasta, cream, butter, parmesan
Chicken parmesan | 1795 | - | |  | Milk, Eggs, Wheat | Chicken, breadcrumbs, eggs, tomatoes, mozzarella
Roast chicken | 1895 | - | | Side |  | Chicken, herbs, garlic, salt
Barbecue ribs | 2295 | - | | Side |  | Pork ribs, barbecue sauce
Pork chop | 1995 | - | | Side |  | Pork, herbs, salt
Shrimp and grits | 1995 | - | |  | Shellfish, Milk | Shrimp, corn grits, cheese, butter
Meatloaf | 1695 | - | |  | Eggs, Wheat | Beef, breadcrumbs, eggs, onions, tomatoes
Chili | 995 | - | | Heat |  | Beef, beans, tomatoes, onions, chili
# Sides > Sides
Steamed broccoli | 495 | - | |  |  | Broccoli, salt
Green beans | 495 | - | |  |  | Green beans, olive oil, garlic
Corn on the cob | 450 | - | |  | Milk | Corn, butter
Baked potato | 495 | - | |  | Milk | Potato, butter, sour cream
Tater tots | 550 | - | |  |  | Potatoes, vegetable oil, salt
Baked beans | 450 | - | |  |  | Navy beans, molasses, tomatoes
Cornbread | 395 | - | | Warmed | Milk, Eggs, Wheat | Corn meal, wheat flour, eggs, milk, butter
Dinner roll | 195 | - | | Warmed | Milk, Wheat | Wheat flour, butter, milk, yeast
Potato salad | 495 | - | |  | Eggs | Potatoes, mayonnaise, celery, onions
Hash browns | 395 | - | |  |  | Potatoes, vegetable oil, salt
Bacon strips | 450 | - | |  |  | Pork bacon
Sausage links | 450 | - | |  |  | Pork sausage
# Starters > Starters
Loaded fries | 995 | - | |  | Milk | Potatoes, cheese, bacon, sour cream, vegetable oil
Fried pickles | 795 | - | |  | Wheat, Eggs, Milk | Pickles, wheat flour, eggs, vegetable oil
Calamari | 1295 | - | |  | Shellfish, Wheat | Squid, wheat flour, vegetable oil, lemon
Spinach artichoke dip | 1095 | - | |  | Milk, Wheat | Spinach, artichokes, cream cheese, wheat bread
Bruschetta | 895 | - | |  | Wheat | Wheat bread, tomatoes, basil, garlic, olive oil
Clam chowder | 895 | - | |  | Shellfish, Milk, Wheat | Clams, potatoes, cream, wheat flour, onions
# Desserts > Desserts
Chocolate cake | 795 | - | |  | Milk, Eggs, Wheat, Soy | Wheat flour, sugar, cocoa, eggs, butter, milk
Carrot cake | 795 | - | |  | Milk, Eggs, Wheat, Tree nuts | Wheat flour, carrots, sugar, eggs, walnuts, cream cheese
Red velvet cake | 795 | - | |  | Milk, Eggs, Wheat | Wheat flour, sugar, cocoa, eggs, cream cheese
Cupcake | 425 | - | |  | Milk, Eggs, Wheat | Wheat flour, sugar, butter, eggs, milk
Cannoli | 595 | - | |  | Milk, Eggs, Wheat | Wheat flour, ricotta, sugar, eggs
Creme brulee | 850 | - | |  | Milk, Eggs | Cream, egg yolks, sugar, vanilla
Bread pudding | 795 | - | | Warmed | Milk, Eggs, Wheat | Wheat bread, milk, eggs, sugar, raisins
Sundae | 795 | - | |  | Milk, Tree nuts | Ice cream, chocolate syrup, whipped cream, walnuts
Sorbet | 550 | - | |  |  | Fruit, sugar, water
Macaron | 325 | - | |  | Milk, Eggs, Tree nuts | Almond flour, egg whites, sugar, butter
# Cold drinks > Cold drinks
Bottled water | 250 | - | |  |  | Water
Lemon-lime soda | 300 | - | | Ice |  | Carbonated water, sugar, flavoring
Orange soda | 300 | - | | Ice |  | Carbonated water, sugar, flavoring
Root beer | 300 | - | | Ice |  | Carbonated water, sugar, flavoring
Cream soda | 300 | - | | Ice |  | Carbonated water, sugar, vanilla flavoring
Apple juice | 350 | - | | Ice |  | Apple juice
Cranberry juice | 350 | - | | Ice |  | Cranberries, water, sugar
Pineapple juice | 350 | - | | Ice |  | Pineapple juice
Strawberry lemonade | 450 | - | | Size, Ice, Sugar |  | Water, lemon juice, strawberries, sugar
Peach iced tea | 395 | - | | Size, Ice, Sugar |  | Black tea, water, peach syrup, ice
Horchata | 450 | - | | Size, Ice |  | Rice, water, sugar, cinnamon
Agua fresca | 450 | - | | Size, Ice, Sugar |  | Fruit, water, sugar, lime
Mango lassi | 550 | - | | Ice | Milk | Yogurt, mango, sugar
Glass of milk | 300 | - | |  | Milk | Milk
Kombucha | 595 | - | |  |  | Tea, sugar, live cultures
# Coffee > Coffee
Double espresso | 375 | - | | Extras |  | Espresso
Cortado | 425 | - | | Milk, Extras | Milk | Espresso, whole milk
Mocha | 525 | - | | Size, Milk, Extras | Milk | Espresso, whole milk, chocolate syrup
Caramel latte | 525 | - | | Size, Milk, Extras | Milk | Espresso, whole milk, caramel syrup
Pumpkin spice latte | 575 | - | | Size, Milk, Extras | Milk | Espresso, whole milk, pumpkin syrup, spices
Iced coffee | 395 | - | | Size, Milk, Ice | Milk | Coffee, whole milk, ice
Iced mocha | 550 | - | | Size, Milk, Ice, Extras | Milk | Espresso, whole milk, chocolate syrup, ice
Nitro cold brew | 550 | - | | Size, Extras |  | Coffee, water
# Tea > Tea
Earl Grey tea | 325 | - | | Size, Milk |  | Black tea, bergamot, water
Peppermint tea | 325 | - | | Size |  | Peppermint, water
Iced chai latte | 525 | - | | Size, Milk, Ice | Milk | Black tea, whole milk, sugar, spices, ice
Iced matcha latte | 550 | - | | Size, Milk, Ice | Milk | Matcha, whole milk, sugar, ice
# Beer and wine > Drinks
IPA | 800 | - | |  | Wheat | Water, barley malt, hops, yeast
Hard cider | 750 | - | |  |  | Apples, yeast
Hard seltzer | 700 | - | |  |  | Carbonated water, alcohol, flavoring
Sparkling wine | 1100 | - | |  |  | Grapes
Margarita | 1200 | - | |  |  | Tequila, orange liqueur, lime juice
Mimosa | 1000 | - | |  |  | Sparkling wine, orange juice
Old fashioned | 1300 | - | |  |  | Whiskey, sugar, bitters
Mojito | 1200 | - | |  |  | Rum, mint, lime juice, sugar, soda water
Bloody Mary | 1200 | - | |  | Fish | Vodka, tomato juice, Worcestershire sauce, lemon
# Chips and snacks > Snacks
Lay's Classic | 199 | - | | | |
Doritos Nacho Cheese | 199 | - | | | |
Doritos Cool Ranch | 199 | - | | | |
Cheetos Crunchy | 199 | - | | | |
Flamin' Hot Cheetos | 199 | - | | | |
Fritos | 199 | - | | | |
Ruffles | 199 | - | | | |
Pringles | 249 | - | | | |
Sun Chips | 199 | - | | | |
Takis Fuego | 229 | - | | | |
Tostitos | 229 | - | | | |
Popcorn | 229 | - | | | |
Pretzels | 199 | - | | | |
Goldfish | 199 | - | | | |
Cheez-It | 199 | - | | | |
Trail mix | 299 | - | | | |
Beef jerky | 499 | - | | | |
Granola bar | 199 | - | | | |
Protein bar | 349 | - | | | |
Salted peanuts | 199 | - | | | |
# Candy and gum > Snacks
Snickers | 179 | - | | | |
Twix | 179 | - | | | |
Kit Kat | 179 | - | | | |
Reese's Cups | 179 | - | | | |
Hershey's Bar | 179 | - | | | |
M&M's Peanut | 179 | - | | | |
Skittles | 179 | - | | | |
Starburst | 179 | - | | | |
Sour Patch Kids | 199 | - | | | |
Gummy bears | 199 | - | | | |
Chewing gum | 179 | - | | | |
Mints | 199 | - | | | |
# Cans and bottles > Drinks
Coca-Cola can | 199 | - | | | |
Diet Coke can | 199 | - | | | |
Coke Zero can | 199 | - | | | |
Pepsi can | 199 | - | | | |
Sprite can | 199 | - | | | |
Dr Pepper can | 199 | - | | | |
Mountain Dew bottle | 249 | - | | | |
Gatorade | 275 | - | | | |
Red Bull | 349 | - | | | |
Monster Energy | 349 | - | | | |
Snapple | 279 | - | | | |
Bottled iced coffee | 399 | - | | | |
Coconut water | 349 | - | | | |
"""
with zipfile.ZipFile(sys.argv[1]) as z:
    foods = {' '.join(f['description'].split()): f for f in json.loads(z.read('surveyDownload.json'))['SurveyFoods']}
out, bad, cat, group = [], [], '', ''
for line in SPEC.strip().splitlines():
    if line.startswith('#'):
        cat, group = line[2:].split(' > ')
        continue
    name, price, food, portion, choices, allergens, ingredients = [x.strip() for x in line.split('|')]
    row = dict(name=name, cat=cat, group=group, price=int(price))
    if ingredients: row['ingredients'] = ingredients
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
cats = list(dict.fromkeys(r['cat'] for r in out))
out.sort(key=lambda r: cats.index(r['cat']))  # one block per category
assert len({r['name'] for r in out}) == len(out), 'duplicate name'
path = pathlib.Path(__file__).parent.parent / 'src' / 'library.json'
path.write_text('[\n' + ',\n'.join(json.dumps(r) for r in out) + '\n]\n', encoding='utf8')
print(len(out), 'items,', sum('cal' in r for r in out), 'with calories,', path.stat().st_size, 'bytes')
