const express = require("express");
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");

const app = express();
const PORT = 10030;
const mysql = require('mysql')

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

// Charger les articles
let articles = [];
const dataFile = path.join(__dirname, "data.json");

if (fs.existsSync(dataFile)) {
  articles = JSON.parse(fs.readFileSync(dataFile, "utf-8"));
  
}

// Page d'accueil
app.get("/", (req, res) => {
  res.render("index", { articles });
});

// Page d’un article
app.get("/article/:id", (req, res) => {
  const article = articles.find(a => a.id == req.params.id);
  if (!article) return res.status(404).send("Article non trouvé");
  res.render("article", { article });
});

// Formulaire de création
app.get("/new", (req, res) => {
  res.render("new");
});

// Soumission d’un article
app.post("/new", (req, res) => {
  const { title, content } = req.body;
  const newArticle = {
    id: Date.now(),
    title,
    content
  };
  articles.push(newArticle);
  fs.writeFileSync(dataFile, JSON.stringify(articles, null, 2));
  res.redirect("/");
});

// Supprimer un article
app.get("/delete/:id", (req, res) => {
  const id = parseInt(req.params.id);

  // Filtrer les articles restants
  articles = articles.filter(article => article.id !== id);

  // Sauvegarder dans data.json
  fs.writeFileSync(dataFile, JSON.stringify(articles, null, 2));
    
  res.redirect("/");
});

// Formulaire de modification
app.get("/edit/:id", (req, res) => {
  const article = articles.find(a => a.id == req.params.id);
  if (!article) return res.status(404).send("Article non trouvé");
  res.render("edit", { article });
});

// Sauvegarde de la modification
app.post("/edit/:id", (req, res) => {
  const { title, content } = req.body;
  const article = articles.find(a => a.id == req.params.id);

  if (!article) return res.status(404).send("Article non trouvé");

  article.title = title;
  article.content = content;

  fs.writeFileSync(dataFile, JSON.stringify(articles, null, 2));
  res.redirect(`/article/${article.id}`);
});

// Page d’un article (affichage + formulaire commentaires)
app.get("/article/:id", (req, res) => {
  const article = articles.find(a => a.id == req.params.id);
  if (!article) return res.status(404).send("Article non trouvé");

  res.render("article", { article });
});

// Ajouter un commentaire
app.post("/article/:id/comment", (req, res) => {
  const article = articles.find(a => a.id == req.params.id);
  if (!article) return res.status(404).send("Article non trouvé");

  if (!article.comments) {
    article.comments = [];
  }

  const { author, text } = req.body;
  article.comments.push({
    author: author || "Anonyme",
    text,
    date: new Date().toLocaleString("fr-FR")
  });

  fs.writeFileSync(dataFile, JSON.stringify(articles, null, 2));
  res.redirect(`/article/${article.id}`);
});

// Ajouter un "like"
app.get("/like/:id", (req, res) => {
  const article = articles.find(a => a.id == req.params.id);
  if (!article) return res.status(404).send("Article non trouvé");

  if (!article.likes) article.likes = 0;
  article.likes++;

  fs.writeFileSync(dataFile, JSON.stringify(articles, null, 2));
  res.redirect(`/article/${article.id}`);
});

// Ajouter un "dislike"
app.get("/dislike/:id", (req, res) => {
  const article = articles.find(a => a.id == req.params.id);
  if (!article) return res.status(404).send("Article non trouvé");

  if (!article.dislikes) article.dislikes = 0;
  article.dislikes++;

  fs.writeFileSync(dataFile, JSON.stringify(articles, null, 2));
  res.redirect(`/article/${article.id}`);
});

connection.end();


//api
app.get('/api/articles', (req, res) => {
    const query = 'SELECT * FROM article';
    connection.query(query, (error, results) => {
        if (error) {
            console.error('Erreur lors de la récupération des articles:', error);
            return res.status(500).json({ error: 'Erreur serveur.' });
        }
        res.json(results);
    });
});

// Lancer serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
});