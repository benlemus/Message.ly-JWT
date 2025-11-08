const express = require("express");
const router = express.Router();
const ExpressError = require("../expressError");
const User = require("../models/user");

const { ensureLoggedIn, ensureCorrectUser } = require("../middleware/auth");

/** GET / - get list of users.
 *
 * => {users: [{username, first_name, last_name, phone}, ...]}
 *
 **/

router.get("/", ensureLoggedIn, async (req, res, next) => {
  try {
    const users = await User.all();
    if (users.length === 0) {
      throw new ExpressError("Could not get users.", 400);
    }
    return res.json({ users });
  } catch (e) {
    return next(e);
  }
});

/** GET /:username - get detail of users.
 *
 * => {user: {username, first_name, last_name, phone, join_at, last_login_at}}
 *
 **/
router.get("/:username", ensureCorrectUser, async (req, res, next) => {
  try {
    const { username } = req.params;
    const user = await User.get(username);
    if (!user) {
      throw new ExpressError("Could not get user.", 400);
    }
    return res.json({ user });
  } catch (e) {
    return next(e);
  }
});

/** GET /:username/to - get messages to user
 *
 * => {messages: [{id,
 *                 body,
 *                 sent_at,
 *                 read_at,
 *                 from_user: {username, first_name, last_name, phone}}, ...]}
 *
 **/
router.get("/:username/to", async (req, res, next) => {
  try {
    const { username } = req.params;
    const messages = await User.messagesTo(username);
    if (messages.length === 0) {
      throw new ExpressError("Could not get messages.", 400);
    }
    return res.json({ messages });
  } catch (e) {
    return next(e);
  }
});

/** GET /:username/from - get messages from user
 *
 * => {messages: [{id,
 *                 body,
 *                 sent_at,
 *                 read_at,
 *                 to_user: {username, first_name, last_name, phone}}, ...]}
 *
 **/

router.get("/:username/from", async (req, res, next) => {
  try {
    const { username } = req.params;
    const messages = await User.messagesFrom(username);
    if (messages.length === 0) {
      throw new ExpressError("Could not get messages.", 400);
    }
    return res.json({ messages });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
