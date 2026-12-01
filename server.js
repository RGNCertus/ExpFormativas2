require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI)
  .then(() => console.log('Conectado a MongoDB Atlas'))
  .catch(err => console.error('Error:', err));

const IncidenciaSchema = new mongoose.Schema({
  consultor: { type: String, required: true },
  fecha: { type: String, required: true },
  estado: { type: String, default: 'Pendiente' },
  entregable: { type: String, required: true },
  tipo: { type: String, required: true },
  descripcion: { type: String, required: true }
}, { timestamps: true });

const ConsultorSchema = new mongoose.Schema({
  nombre: { type: String, required: true, unique: true },
  estado: { type: String, default: 'Activo' }
}, { timestamps: true });

const Incidencia = mongoose.model('Incidencia', IncidenciaSchema);
const Consultor = mongoose.model('Consultor', ConsultorSchema);

app.get('/api/incidencias', async (req, res) => {
  try { res.json(await Incidencia.find().sort({ createdAt: -1 })); } 
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/incidencias', async (req, res) => {
  try { res.status(201).json(await new Incidencia(req.body).save()); } 
  catch (e) { res.status(400).json({ error: e.message }); }
});

app.delete('/api/incidencias/:id', async (req, res) => {
  try { await Incidencia.findByIdAndDelete(req.params.id); res.json({ ok: true }); } 
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/consultores', async (req, res) => {
  try { res.json(await Consultor.find().sort({ nombre: 1 })); } 
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/consultores', async (req, res) => {
  try { res.status(201).json(await new Consultor(req.body).save()); } 
  catch (e) { res.status(400).json({ error: e.message }); }
});

app.put('/api/consultores/:id', async (req, res) => {
  try { res.json(await Consultor.findByIdAndUpdate(req.params.id, req.body, { new: true })); } 
  catch (e) { res.status(400).json({ error: e.message }); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend en http://localhost:${PORT}`));