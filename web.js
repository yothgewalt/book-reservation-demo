const { default: axios } = require("axios");
const express = require("express");

const app = express();

app.set("view engine", "ejs");
app.use(express.json());

app.get("/", async (_, res) => {
    const users = await axios.get("http://localhost:8080/users")
    console.log(users.data);

    return res.render("index", { users: users.data });
})

app.get("/library", async (_, res) => {
    return res.render("library")
})

app.listen(3000, () => {
    console.log("Server is running on port 3000");
})