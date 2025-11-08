const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const ExpressError = require("../expressError");
const User = require("../models/user");
const jwt = require("jsonwebtoken");
const { SECRET_KEY } = require("../config");

/** POST /login - login: {username, password} => {token}
 *
 * Make sure to update their last-login!
 *
 **/

router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      throw new ExpressError("Missing Username or password", 400);
    }
    const user = await User.get(username);

    if (user) {
      if (await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ username }, SECRET_KEY);
        await User.updateLoginTimestamp(username);
        return res.json({ token });
      }
    }
    throw new ExpressError("Invalid username/password", 400);
  } catch (e) {
    return next(e);
  }
});

/** POST /register - register user: registers, logs in, and returns token.
 *
 * {username, password, first_name, last_name, phone} => {token}.
 *
 *  Make sure to update their last-login!
 */

router.post("/register", async (req, res, next) => {
  try {
    const { username, password, first_name, last_name, phone } = req.body;

    if (!username || !password || !first_name || !last_name || !phone) {
      throw new ExpressError("Missing fields", 400);
    }

    const regUser = await User.register({
      username,
      password,
      first_name,
      last_name,
      phone,
    });

    const user = await User.get(username);

    if (user) {
      if (await bcrypt.compare(password, regUser.password)) {
        const token = jwt.sign({ username }, SECRET_KEY);
        await User.updateLoginTimestamp(username);
        return res.status(201).json({ token });
      }
    }
    throw new ExpressError("Could not register", 400);
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
