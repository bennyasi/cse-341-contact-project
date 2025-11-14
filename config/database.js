const { MongoClient } = require('mongodb');
require('dotenv').config();

const connectionString = process.env.MONGODB_URI;

if (!connectionString) {
  console.error('❌ MONGODB_URI environment variable is not defined');
  process.exit(1);
}

const client = new MongoClient(connectionString, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

let db = null;
let contactsCollection = null;

async function connectToDatabase() {
  try {
    console.log('🔄 Attempting to connect to MongoDB...');
    await client.connect();
    db = client.db(); // uses db name from URI
    contactsCollection = db.collection('contactsdb');

    console.log('✅ Successfully connected to MongoDB Atlas');
    console.log(`📊 Database: ${db.databaseName}`);
    console.log(`📁 Collection: contactsdb`);

    return contactsCollection;
  } catch (error) {
    console.error('❌ Error connecting to MongoDB:', error);
    process.exit(1);
  }
}

function getContactsCollection() {
  if (!contactsCollection) throw new Error('Database not connected. Call connectToDatabase first.');
  return contactsCollection;
}

module.exports = { connectToDatabase, getContactsCollection };
