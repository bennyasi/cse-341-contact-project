const express = require('express');
const router = express.Router();

// Example contact data (replace with your MongoDB model)
const contacts = [
  { id: 1, name: 'Alice', email: 'alice@example.com' },
  { id: 2, name: 'Bob', email: 'bob@example.com' }
];

// GET all contacts
router.get('/', (req, res) => {
  res.json(contacts);
});

// GET single contact by ID
router.get('/:id', (req, res) => {
  const contact = contacts.find(c => c.id === parseInt(req.params.id));
  if (!contact) return res.status(404).send('Contact not found');
  res.json(contact);
});

module.exports = router;
