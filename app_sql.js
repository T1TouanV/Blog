const express = require("express");
const session = require('express-session');
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");

const app = express();
const PORT = 3000;
const mysql = require('mysql')

// Pour la session
app.use(session({
 cookieName: 'MaSession',
 secret: 'P@ssw0rd',
 duration: 30 * 60 * 10000,
 activeDuration: 5 * 60 * 10000,
 httpOnly: true,
 secure: true,
 ephemeral: true
}));

function requireLogin(req, res, next) {
 if (!req.session.user) {
 res.render('login', {page: "login"});
 } else {
 next();
 }
}

app.get('/login', requireLogin, function (req, res) {
 res.render('index', {user: req.session.user});
});

app.post('/login', function (req, res) {
 var login = req.body.login ? req.body.login.toString() : "";
 var mdp = req.body.password ? req.body.password.toString() : "";
 if(login== 'monlogin' && mdp=='Passw0rd'){
 req.session.user={login:login,mdp :mdp};
 res.redirect('/');
 console.log(login);
 console.log(mdp);
 }
 else res.render('login') ;
 });

 // Connexion BDD
var connection = mysql.createConnection({
    host : '192.168.4.1',
    user : 'sqltvalette',
    password : 'savary85*',
    database : 'tvalette_blog',
    ssl : {
      rejectUnauthorized: false
    }
});

connection.connect(function(err){
    if(err)throw err;
    console.log("Connection ok")
});

// Middleware
app.use(express.static(path.join(__dirname, "public")));
app.use(bodyParser.urlencoded({ extended: true }));

// Config EJS
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Charger les article
let article = [];
const dataFile = path.join(__dirname, "data.json");

if (fs.existsSync(dataFile)) {
  article = JSON.parse(fs.readFileSync(dataFile, "utf-8"));
  
}

// Page d’accueil (liste article)
app.get("/", (req, res) => {
  connection.query("SELECT * FROM article", (err, results) => {
    if (err) throw err;
    res.render("index", { articles: results });
  });
});

// Page d’un article
app.get("/article/:id", (req, res) => {
  const id = req.params.id;
  connection.query("SELECT * FROM article WHERE id = ?", [id], (err, results) => {
    if (err) throw err;
    if (results.length === 0) return res.status(404).send("Article non trouvé");

    const article = results[0];

    // Charger les commentaires
    connection.query("SELECT * FROM commentaire WHERE id = ?", [id], (err, commentaire) => {
      if (err) throw err;
      res.render("article", { article, commentaire });
    });
  });
});

// Nouveau formulaire
app.get("/new", (req, res) => {
  res.render("new");
});

// Sauvegarde nouvel article
app.post("/new", (req, res) => {
  const { title, content } = req.body;
  connection.query("INSERT INTO article (title, content) VALUES (?, ?)", [title, content], err => {
    if (err) throw err;
    res.redirect("/");
  });
});

// Supprimer un article
app.get("/delete/:id", (req, res) => {
  connection.query("DELETE FROM article WHERE id = ?", [req.params.id], err => {
    if (err) throw err;
    res.redirect("/");
  });
});

// Modifier un article
app.get("/edit/:id", (req, res) => {
  connection.query("SELECT * FROM article WHERE id = ?", [req.params.id], (err, results) => {
    if (err) throw err;
    if (results.length === 0) return res.status(404).send("Article non trouvé");
    res.render("edit", { article: results[0] });
  });
});

app.post("/edit/:id", (req, res) => {
  const { title, content } = req.body;
  connection.query("UPDATE article SET title = ?, content = ? WHERE id = ?", [title, content, req.params.id], err => {
    if (err) throw err;
    res.redirect(`/article/${req.params.id}`);
  });
});

// Ajouter un commentaire
app.post("/article/:id/comment", (req, res) => {
  const { author, text } = req.body;
  connection.query(
    "INSERT INTO commentaire (author, content, date) VALUES (?, ?, ?)",[author || "Anonyme", text, new Date().toLocaleString("fr-FR")],
    err => {
      if (err) throw err;
      res.redirect(`/article/${req.params.id}`);
    }
  );
});

// Lancer serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
});