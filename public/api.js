const API_URL = 'https://certus-incidencias-backend.onrender.com/api';

export async function getIncidencias() {
  const res = await fetch(`${API_URL}/incidencias`);
  return res.json();
}

export async function createIncidencia(data) {
  const res = await fetch(`${API_URL}/incidencias`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function deleteIncidencia(id) {
  await fetch(`${API_URL}/incidencias/${id}`, { method: 'DELETE' });
}

export async function getConsultores() {
  const res = await fetch(`${API_URL}/consultores`);
  return res.json();
}

export async function createConsultor(data) {
  const res = await fetch(`${API_URL}/consultores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function updateConsultor(id, data) {
  const res = await fetch(`${API_URL}/consultores/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}