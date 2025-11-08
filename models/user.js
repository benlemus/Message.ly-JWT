const bcrypt = require("bcrypt");
const { BCRYPT_WORK_FACTOR } = require("../config");
const db = require("../db");
const ExpressError = require("../expressError");
/** User class for message.ly */

/** User of the site. */

class User {
  /** register new user -- returns
   *    {username, password, first_name, last_name, phone}
   */

  static async register({ username, password, first_name, last_name, phone }) {
    const hashedPass = await bcrypt.hash(password, BCRYPT_WORK_FACTOR);

    const date = new Date();

    const result = await db.query(
      `
      INSERT INTO users (username, password, first_name, last_name, phone, join_at, last_login_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING username, password, first_name, last_name, phone`,
      [username, hashedPass, first_name, last_name, phone, date]
    );

    return result.rows[0];
  }

  /** Authenticate: is this username/password valid? Returns boolean. */

  static async authenticate(username, password) {
    const result = await db.query(
      `
        SELECT password
        FROM users
        WHERE username = $1`,
      [username]
    );

    const user = result.rows[0];

    if (!user) {
      throw new ExpressError("Invalid username/password", 400);
    }
    return await bcrypt.compare(password, user.password);
  }

  /** Update last_login_at for user */

  static async updateLoginTimestamp(username) {
    const result = await db.query(
      `
    UPDATE users
    SET last_login_at = NOW()
    WHERE username = $1
    RETURNING last_login_at
    `,
      [username]
    );

    return result.rows[0].last_login_at;
  }

  /** All: basic info on all users:
   * [{username, first_name, last_name, phone}, ...] */

  static async all() {
    const results = await db.query(
      `SELECT username, 
         first_name,  
         last_name, 
         phone 
       FROM users
       ORDER BY first_name, last_name`
    );
    return results.rows;
  }

  /** Get: get user by username
   *
   * returns {username,
   *          first_name,
   *          last_name,
   *          phone,
   *          join_at,
   *          last_login_at } */

  static async get(username) {
    const results = await db.query(
      `SELECT username,
        password, 
         first_name,  
         last_name, 
         phone,
         join_at,
         last_login_at
        FROM users WHERE username = $1`,
      [username]
    );

    const user = results.rows[0];

    if (!user) {
      throw new ExpressError(`No such user: ${username}`, 400);
    }

    return user;
  }

  /** Return messages from this user.
   *
   * [{id, to_user, body, sent_at, read_at}]
   *
   * where to_user is
   *   {username, first_name, last_name, phone}
   */

  static async messagesFrom(username) {
    const results = await db.query(
      `
      SELECT 
        m.id,
        m.to_username,
        t.username,
        t.first_name,
        t.last_name,
        t.phone,
        m.body,
        m.sent_at,
        m.read_at
      FROM messages as m
        JOIN users as t ON m.to_username = t.username
      WHERE m.from_username = $1
      ORDER BY m.sent_at DESC`,
      [username]
    );

    return results.rows.map((row) => ({
      id: row.id,
      to_user: {
        username: row.username,
        first_name: row.first_name,
        last_name: row.last_name,
        phone: row.phone,
      },
      body: row.body,
      sent_at: row.sent_at,
      read_at: row.read_at,
    }));
  }

  /** Return messages to this user.
   *
   * [{id, from_user, body, sent_at, read_at}]
   *
   * where from_user is
   *   {username, first_name, last_name, phone}
   */

  static async messagesTo(username) {
    const results = await db.query(
      `
      SELECT 
        m.id,
        m.from_username,
        f.username,
        f.first_name,
        f.last_name,
        f.phone,
        m.body,
        m.sent_at,
        m.read_at
      FROM messages as m
        JOIN users as f ON m.from_username = f.username
      WHERE m.to_username = $1
      ORDER BY m.sent_at DESC`,
      [username]
    );

    return results.rows.map((row) => ({
      id: row.id,
      from_user: {
        username: row.username,
        first_name: row.first_name,
        last_name: row.last_name,
        phone: row.phone,
      },
      body: row.body,
      sent_at: row.sent_at,
      read_at: row.read_at,
    }));
  }
}

module.exports = User;
