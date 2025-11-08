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

  /** GET /messages/:id => list of messages  */

  describe("GET /messages/:id", function () {
    test("can a message by id", async function () {
      let res = await request(app)
        .get(`/messages/${m1.id}`)
        .send({ _token: token });

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        message: {
          id: m1.id,
          body: m1.body,
          sent_at: expect.any(String),
          read_at: null,
          from_user: {
            username: "test1",
            first_name: "Test1",
            last_name: "Testy1",
            phone: "+14155550000",
          },
          to_user: {
            username: "test2",
            first_name: "Test2",
            last_name: "Testy2",
            phone: "+14144440000",
          },
        },
      });
    });
  });

  /** POST /messages => new message  */

  describe("POST /messages", function () {
    test("can create a new message", async function () {
      let res = await request(app).post("/messages").send({
        _token: token,
        to_username: "test2",
        body: "test message to user test2",
      });

      expect(res.statusCode).toBe(201);
      expect(res.body).toEqual({
        message: {
          id: expect.any(Number),
          body: "test message to user test2",
          sent_at: expect.any(String),
          from_username: "test1",
          to_username: "test2",
        },
      });
    });

    test("can't create message without body", async function () {
      let res = await request(app)
        .post("/messages")
        .send({ _token: token, to_username: "test2" });

      expect(res.statusCode).toBe(400);
    });
  });

  describe("POST /:id/read", function () {
    test("can mark users message as read", async function () {
      let res = await request(app)
        .post(`/messages/${m2.id}/read`)
        .send({ _token: token });

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        message: {
          id: m2.id,
          read_at: expect.any(String),
          to_username: "test1",
        },
      });
    });

    test("can't mark messageas read if current username != to_username", async function () {
      let res = await request(app)
        .post(`/messages/${m1.id}/read`)
        .send({ _token: token });

      expect(res.statusCode).toBe(401);
    });
  });
});

afterAll(async function () {
  await db.end();
});
