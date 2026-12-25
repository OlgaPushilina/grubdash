const path = require("path");

// Use the existing dishes data
const dishes = require(path.resolve("src/data/dishes-data"));

// Use this function to assign ID's when necessary
const nextId = require("../utils/nextId");

// ----- Validation middleware -----

// Checks that the request body has a non-empty string for the given property
function bodyHasProperty(propertyName) {
  return function (req, res, next) {
    const { data = {} } = req.body;
    const value = data[propertyName];
    if (typeof value === "string" && value.trim() !== "") {
      return next();
    }
    next({ status: 400, message: `Dish must include a ${propertyName}` });
  };
}

// Checks that price is an integer greater than zero
function priceIsValid(req, res, next) {
  const { data: { price } = {} } = req.body;
  if (price === undefined || price === null || price === "") {
    return next({ status: 400, message: "Dish must include a price" });
  }
  if (!Number.isInteger(price) || price <= 0) {
    return next({
      status: 400,
      message: "Dish must have a price that is an integer greater than 0",
    });
  }
  next();
}

// Looks up the dish by :dishId and stores it in res.locals
function dishExists(req, res, next) {
  const { dishId } = req.params;
  const foundDish = dishes.find((dish) => dish.id === dishId);
  if (foundDish) {
    res.locals.dish = foundDish;
    return next();
  }
  next({ status: 404, message: `Dish does not exist: ${dishId}.` });
}

// If data.id is given, it must match :dishId
function idMatchesRoute(req, res, next) {
  const { dishId } = req.params;
  const { data: { id } = {} } = req.body;
  if (id && id !== dishId) {
    return next({
      status: 400,
      message: `Dish id does not match route id. Dish: ${id}, Route: ${dishId}`,
    });
  }
  next();
}

const validateDish = [
  bodyHasProperty("name"),
  bodyHasProperty("description"),
  bodyHasProperty("image_url"),
  priceIsValid,
];

// ----- Route handlers -----

function list(req, res) {
  res.json({ data: dishes });
}

function create(req, res) {
  const { data: { name, description, price, image_url } = {} } = req.body;
  const newDish = {
    id: nextId(),
    name,
    description,
    price,
    image_url,
  };
  dishes.push(newDish);
  res.status(201).json({ data: newDish });
}

function read(req, res) {
  res.json({ data: res.locals.dish });
}

function update(req, res) {
  const dish = res.locals.dish;
  const { data: { name, description, price, image_url } = {} } = req.body;

  // Keep the original id; only update the editable fields
  dish.name = name;
  dish.description = description;
  dish.price = price;
  dish.image_url = image_url;

  res.json({ data: dish });
}

module.exports = {
  list,
  create: [...validateDish, create],
  read: [dishExists, read],
  update: [dishExists, idMatchesRoute, ...validateDish, update],
};
