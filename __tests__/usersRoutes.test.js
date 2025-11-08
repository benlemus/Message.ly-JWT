const request = require("supertest");
const app = require("../app");
const db = require("../db");
const User = require("../models/user");
const Message = require("../models/message");

let u1;
let u2;
let m1;
let m2;
let token;

describe("Users Routes Test", function () {
  beforeEach(async function () {
    await db.query("DELETE FROM messages");
    await db.query("DELETE FROM users");

    u1 = await User.register({
      username: "test1",
      password: "password",
      first_name: "Test1",
      last_name: "Testy1",
      phone: "+14155550000",
    });

    u2 = await User.register({
      username: "test2",
      password: "password",
      first_name: "Test2",
      last_name: "Testy2",
      phone: "+14144440000",
    });

    m1 = await Message.create({
      from_username: u1.username,
      to_username: u2.username,
      body: "from u1 to u2",
    });

    m2 = await Message.create({
      from_username: u2.username,
      to_username: u1.username,
      body: "from u2 to u1",
    });

    const login = await request(app)
      .post("/auth/login")
      .send({ username: "test1", password: "password" });

    token = login.body.token;
  });

  /** GET /users => list of users  */

  describe("GET /users", function () {
    test("can get list of users", async function () {
      let res = await request(app).get("/users").send({ _token: token });

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        users: [
          {
            username: "test1",
            first_name: "Test1",
            last_name: "Testy1",
            phone: "+14155550000",
          },
          {
            username: "test2",
            first_name: "Test2",
            last_name: "Testy2",
            phone: "+14144440000",
          },
        ],
      });
    });
  });

  /** POST /auth/login => token  */

  describe("GET /users/:username", function () {
    test("can get user details", async function () {
      let res = await request(app).get("/users/test1").send({ _token: token });

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        user: {
          first_name: "Test1",
          join_at: expect.any(String),
          last_login_at: expect.any(String),
          last_name: "Testy1",
          password: expect.any(String),
          phone: "+14155550000",
          username: "test1",
        },
      });
    });

    test("can't get with wrong username", async function () {
      let res = await request(app).get("/users/wrong").send({ _token: token });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /users/:username/to", function () {
    test("can get messages to user", async function () {
      let res = await request(app)
        .get("/users/test1/to")
        .send({ _token: token });

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        messages: [
          {
            body: "from u2 to u1",
            from_user: {
              first_name: "Test2",
              last_name: "Testy2",
              phone: "+14144440000",
              username: "test2",
            },
            id: m2.id,
            read_at: null,
            sent_at: expect.any(String),
          },
        ],
      });
    });

    test("can't get messages to with wrong username", async function () {
      let res = await request(app)
        .get("/users/wrong/to")
        .send({ _token: token });

      expect(res.statusCode).toBe(400);
    });
  });

  describe("GET /users/:username/from", function () {
    test("can get messages from user", async function () {
      let res = await request(app)
        .get("/users/test1/from")
        .send({ _token: token });

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        messages: [
          {
            body: "from u1 to u2",
            to_user: {
              first_name: "Test2",
              last_name: "Testy2",
              phone: "+14144440000",
              username: "test2",
            },
            id: m1.id,
            read_at: null,
            sent_at: expect.any(String),
          },
        ],
      });
    });

    test("can't get messages from with wrong username", async function () {
      let res = await request(app)
        .get("/users/wrong/from")
        .send({ _token: token });

      expect(res.statusCode).toBe(400);
    });
  });
});

afterAll(async function () {
  await db.end();
});
