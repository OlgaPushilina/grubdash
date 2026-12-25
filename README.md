## Reflection

### Problem-solving approach

I started by reading the requirements and the test files to understand what each route needed to do and what errors it should return. The starter code already had the error handlers and the `nextId` function, so most of the work was in the dishes and orders controllers and routers.

I worked on one piece at a time - dishes first, because they're simpler, then orders. For each resource I wrote the controller first and then connected the router. I ran the tests after every step to see what was passing. Once all the tests passed, I went through the written spec route by route and compared the real responses with it. That's how I caught two small things the tests didn't check: the price error message should say "integer", not "number", and the quantity error should start with a lowercase "dish".

### Key technical decisions

I split the validation into small middleware functions, each doing one job - `bodyHasProperty`, `dishesAreValid`, `orderExists`, `idMatchesRoute`, and so on. Each route is just a list of these checks with the handler at the end. POST and PUT share the same checks, so I didn't have to write them twice. The trade-off is more small functions to keep track of, but each one is short and easy to read.

I also put the "does this item exist" check first on every route that uses an id. So if you try to update an order that isn't there, you get a 404 instead of a confusing "missing field" 400. When the item is found, it's saved in `res.locals`, so the later functions don't have to search the array again.

The routers only connect URLs to handlers. Any method a route doesn't support goes to `methodNotAllowed`, which is how `DELETE /dishes/:dishId` returns 405 - dishes can't be deleted.

### How the code follows the design

`GET /orders` is a good example of the whole flow. `app.js` sends everything under `/orders` to the orders router. The router sends GET on `/` to the `list` function in the controller, and `list` just returns `{ data: orders }`. There's nothing to validate, so it's one line.

The other order routes build on that. `POST /orders` runs the field and dish checks before creating the order with a new id from `nextId()`. `PUT` adds checks for the id and the status, and `DELETE` only works if the order is still pending.

## Process log

1. Set up Git and connected the project to GitHub
2. Read the starter code and tests - 63 of 68 tests were failing
3. Built the dishes controller and router - all dishes tests passed
4. Built the orders controller and router - all 68 tests passed
5. Checked every route against the written spec and fixed two error messages
6. Wrote the README

## AI Use Disclosure

Yes - I used AI tools to help for this project. I asked AI to explain concepts I haven't fully understand. I shared my plan to implement the project and asked for feedback. It helped me to debug, when I got an error I asked what this error message meant and how I could fix it. AI tools also helped me to locate parts of the official docs that cover the concepts I needed.

## Area to improve

I could further improve the project by using a real database. Currently everything lives in arrays, so all changes are lost when the server restarts. Moving to database would keep the data.