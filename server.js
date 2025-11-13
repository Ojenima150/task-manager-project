import express from "express";
import http from "http";
import { Server } from "socket.io";
import bodyParser from "body-parser";
import { sequelize } from "./config/db.js";
import { Task } from "./models/Task.js";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Middleware
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());

// Sync DB
await sequelize.sync({ alter: true });

// ============ ROUTES =============

// Home page
app.get("/", async (req, res) => {
  const tasks = await Task.findAll({ order: [["order", "ASC"]] });
  res.render("index", { tasks });
});

// Add task
app.post("/add", async (req, res) => {
  const newTask = await Task.create({ title: req.body.title });
  io.emit("taskAdded", newTask);
  res.redirect("/");
});

// Delete task
app.post("/delete/:id", async (req, res) => {
  await Task.destroy({ where: { id: req.params.id } });
  io.emit("taskDeleted", req.params.id);
  res.redirect("/");
});

// Update task
app.post("/update/:id", async (req, res) => {
  const task = await Task.findByPk(req.params.id);
  if (task) {
    task.title = req.body.title;
    await task.save();
    io.emit("taskUpdated", task);
  }
  res.redirect("/");
});

// Reorder (drag & drop)
app.post("/reorder", async (req, res) => {
  const { order } = req.body;
  for (const item of order) {
    await Task.update({ order: item.order }, { where: { id: item.id } });
  }
  io.emit("tasksReordered", order);
  res.json({ success: true });
});

// Admin dashboard
app.get("/admin", async (req, res) => {
  const tasks = await Task.findAll();
  res.render("admin", { tasks });
});

io.on("connection", socket => {
  console.log("✅ Client connected");
});

const PORT = 5000;
server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
