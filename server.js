const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Inicializa o Banco de Dados
const db = new sqlite3.Database(path.join(__dirname, 'data', 'vitrine.sqlite'));

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS containers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        url TEXT NOT NULL,
        descricao TEXT,
        icone TEXT DEFAULT '📦',
        categoria TEXT DEFAULT 'Geral',
        favorito INTEGER DEFAULT 0,
        criado_em TEXT DEFAULT (datetime('now'))
    )`);

    // Migração: adiciona colunas novas se não existirem
    db.run(`ALTER TABLE containers ADD COLUMN categoria TEXT DEFAULT 'Geral'`, () => {});
    db.run(`ALTER TABLE containers ADD COLUMN favorito INTEGER DEFAULT 0`, () => {});
    db.run(`ALTER TABLE containers ADD COLUMN criado_em TEXT DEFAULT (datetime('now'))`, () => {});
});

// --- ROTAS CRUD ---

// Listar todos (Read)
app.get('/api/containers', (req, res) => {
    db.all("SELECT * FROM containers ORDER BY favorito DESC, nome ASC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Cadastrar novo (Create)
app.post('/api/containers', (req, res) => {
    const { nome, url, descricao, icone, categoria } = req.body;
    if (!nome || !url) return res.status(400).json({ error: 'Nome e URL são obrigatórios.' });
    db.run(
        "INSERT INTO containers (nome, url, descricao, icone, categoria) VALUES (?, ?, ?, ?, ?)",
        [nome.trim(), url.trim(), descricao || '', icone || '📦', categoria || 'Geral'],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, nome, url, descricao, icone, categoria, favorito: 0 });
        }
    );
});

// Atualizar (Update)
app.put('/api/containers/:id', (req, res) => {
    const { nome, url, descricao, icone, categoria, favorito } = req.body;
    db.run(
        "UPDATE containers SET nome=?, url=?, descricao=?, icone=?, categoria=?, favorito=? WHERE id=?",
        [nome, url, descricao, icone || '📦', categoria || 'Geral', favorito ? 1 : 0, req.params.id],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ updated: this.changes });
        }
    );
});

// Excluir (Delete)
app.delete('/api/containers/:id', (req, res) => {
    db.run("DELETE FROM containers WHERE id = ?", req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

const PORT = 8080;
app.listen(PORT, () => console.log(`Vitrine operando na porta ${PORT}`));
