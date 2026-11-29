// Deletes ALL data (users, tools, reservations, ratings). Tables stay.
// Run with: npm run reset
const db = require('../config/db');
db.exec('DELETE FROM damage_report_photos; DELETE FROM damage_reports; DELETE FROM user_reviews; DELETE FROM message_reads; DELETE FROM messages; DELETE FROM app_ratings; DELETE FROM reservations; DELETE FROM tools; DELETE FROM users;');
db.exec("DELETE FROM sqlite_sequence WHERE name IN ('users','tools','reservations');");
console.log('Database is now empty.');
