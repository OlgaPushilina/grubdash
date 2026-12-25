const path = require("path");

// Use the existing order data
const orders = require(path.resolve("src/data/orders-data"));

// Use this function to assigh ID's when necessary
const nextId = require("../utils/nextId");

const VALID_STATUSES = ["pending", "preparing", "out-for-delivery", "delivered"];

// ----- Validation middleware -----

// Checks that the request body has a non-empty string for the given property
function bodyHasProperty(propertyName) {
  return function (req, res, next) {
    const { data = {} } = req.body;
    const value = data[propertyName];
    if (typeof value === "string" && value.trim() !== "") {
      return next();
    }
    next({ status: 400, message: `Order must include a ${propertyName}` });
  };
}

// Checks that dishes is a non-empty array and every dish has a valid quantity
function dishesAreValid(req, res, next) {
  const { data: { dishes } = {} } = req.body;

  if (dishes === undefined || dishes === null) {
    return next({ status: 400, message: "Order must include a dish" });
  }
  if (!Array.isArray(dishes) || dishes.length === 0) {
    return next({
      status: 400,
      message: "Order must include at least one dish",
    });
  }

  // The error names the dish's position (index) in the array
  for (let index = 0; index < dishes.length; index++) {
    const { quantity } = dishes[index];
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return next({
        status: 400,
        message: `dish ${index} must have a quantity that is an integer greater than 0`,
      });
    }
  }
  next();
}

// Checks that status is one of the allowed values (used on update)
function statusIsValid(req, res, next) {
  const { data: { status } = {} } = req.body;
  if (VALID_STATUSES.includes(status)) {
    return next();
  }
  next({
    status: 400,
    message:
      "Order must have a status of pending, preparing, out-for-delivery, delivered",
  });
}

// An order that has already been delivered cannot be changed
function orderIsNotDelivered(req, res, next) {
  if (res.locals.order.status === "delivered") {
    return next({ status: 400, message: "A delivered order cannot be changed" });
  }
  next();
}

// Looks up the order by :orderId and stores it in res.locals
function orderExists(req, res, next) {
  const { orderId } = req.params;
  const foundOrder = orders.find((order) => order.id === orderId);
  if (foundOrder) {
    res.locals.order = foundOrder;
    return next();
  }
  next({ status: 404, message: `Order does not exist: ${orderId}.` });
}

// If data.id is given, it must match :orderId
function idMatchesRoute(req, res, next) {
  const { orderId } = req.params;
  const { data: { id } = {} } = req.body;
  if (id && id !== orderId) {
    return next({
      status: 400,
      message: `Order id does not match route id. Order: ${id}, Route: ${orderId}.`,
    });
  }
  next();
}

// Only pending orders can be deleted
function orderIsPending(req, res, next) {
  if (res.locals.order.status !== "pending") {
    return next({
      status: 400,
      message: "An order cannot be deleted unless it is pending",
    });
  }
  next();
}

const validateOrder = [
  bodyHasProperty("deliverTo"),
  bodyHasProperty("mobileNumber"),
  dishesAreValid,
];

// ----- Route handlers -----

function list(req, res) {
  res.json({ data: orders });
}

function create(req, res) {
  const {
    data: { deliverTo, mobileNumber, status = "pending", dishes } = {},
  } = req.body;
  const newOrder = {
    id: nextId(),
    deliverTo,
    mobileNumber,
    status,
    dishes,
  };
  orders.push(newOrder);
  res.status(201).json({ data: newOrder });
}

function read(req, res) {
  res.json({ data: res.locals.order });
}

function update(req, res) {
  const order = res.locals.order;
  const { data: { deliverTo, mobileNumber, status, dishes } = {} } = req.body;

  // Keep the original id; only update the editable fields
  order.deliverTo = deliverTo;
  order.mobileNumber = mobileNumber;
  order.status = status;
  order.dishes = dishes;

  res.json({ data: order });
}

function destroy(req, res) {
  const index = orders.findIndex((order) => order.id === res.locals.order.id);
  orders.splice(index, 1);
  res.sendStatus(204);
}

module.exports = {
  list,
  create: [...validateOrder, create],
  read: [orderExists, read],
  update: [
    orderExists,
    idMatchesRoute,
    ...validateOrder,
    statusIsValid,
    orderIsNotDelivered,
    update,
  ],
  delete: [orderExists, orderIsPending, destroy],
};
