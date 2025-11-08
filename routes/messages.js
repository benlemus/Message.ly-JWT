const express = require("express");
const router = express.Router();
const ExpressError = require("../expressError");
const Message = require("../models/message");

const { ensureLoggedIn } = require("../middleware/auth");

/** GET /:id - get detail of message.
 *
 * => {message: {id,
 *               body,
 *               sent_at,
 *               read_at,
 *               from_user: {username, first_name, last_name, phone},
 *               to_user: {username, first_name, last_name, phone}}
 *
 * Make sure that the currently-logged-in users is either the to or from user.
 *
 **/
router.get("/:id", ensureLoggedIn, async (req, res, next) => {
  try {
    const { id } = req.params;
    const message = await Message.get(id);
    if (!message) {
      throw new ExpressError("Could not get message.", 400);
    }

    const curUsername = req.user.username;

    const from = message.from_user.username === curUsername;
    const to = message.to_user.username === curUsername;

    if (!from && !to) {
      throw new ExpressError("Unauthorized to view this message", 400);
    }

    return res.json({ message });
  } catch (e) {
    return next(e);
  }
});

/** POST / - post message.
 *
 * {to_username, body} =>
 *   {message: {id, from_username, to_username, body, sent_at}}
 *
 **/
router.post("/", ensureLoggedIn, async (req, res, next) => {
  try {
    const { to_username, body } = req.body;
    if (!to_username || !body) {
      throw new ExpressError("All fields required.", 400);
    }

    const curUsername = req.user.username;
    const message = await Message.create({
      from_username: curUsername,
      to_username,
      body,
    });

    return res.status(201).json({ message });
  } catch (e) {
    return next(e);
  }
});

/** POST/:id/read - mark message as read:
 *
 *  => {message: {id, read_at}}
 *
 * Make sure that the only the intended recipient can mark as read.
 *
 **/

router.post("/:id/read", ensureLoggedIn, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id) {
      throw new ExpressError("ID required.", 400);
    }

    const curUsername = req.user.username;

    const message = await Message.markRead(id);

    if (message.to_username !== curUsername) {
      throw new ExpressError("Unauthorized to read this message", 401);
    }

    return res.json({ message });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
