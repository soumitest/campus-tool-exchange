// ============================================================
// Seeds the database with demo users, tools and a reservation
// so the app is immediately usable after `npm run seed`.
// Run with: npm run seed
// ============================================================
const bcrypt = require('bcryptjs');
const db = require('../config/db');

function seed() {
  console.log('Seeding database...');

  // Clear existing data (order matters because of foreign keys)
  db.exec('DELETE FROM reservations; DELETE FROM tools; DELETE FROM users;');

  const passwordHash = bcrypt.hashSync('test1234', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, study_program, campus)
    VALUES (@name, @email, @password_hash, @study_program, @campus)
  `);

  const users = [
    { name: 'Max Mustermann', email: 'max.mustermann@stud.hshl.de', password_hash: passwordHash, study_program: 'Wirtschaftsingenieurwesen', campus: 'Hamm' },
    { name: 'Julia Neumann',  email: 'julia.neumann@stud.hshl.de',  password_hash: passwordHash, study_program: 'Informatik',              campus: 'Lippstadt' },
    { name: 'Felix Schmidt',  email: 'felix.schmidt@stud.hshl.de',  password_hash: passwordHash, study_program: 'Maschinenbau',            campus: 'Hamm' },
  ];

  const userIds = users.map((u) => insertUser.run(u).lastInsertRowid);

  const insertTool = db.prepare(`
    INSERT INTO tools (name, description, category, image_url, location, is_available, owner_id)
    VALUES (@name, @description, @category, @image_url, @location, @is_available, @owner_id)
  `);

  const tools = [
    { name: 'Akkuschrauber Bosch', description: 'Sehr gut erhaltener Akkuschrauber inkl. Ladegerät und Koffer.', category: 'power_tools', image_url: '/images/akkuschrauber.jpg', location: 'Hamm, Bibliothek', is_available: 1, owner_id: userIds[0] },
    { name: 'Bohrhammer Makita', description: 'Kräftiger Bohrhammer für größere Bohrarbeiten.', category: 'drills', image_url: '/images/bohrhammer.jpg', location: 'Hamm, Mensa', is_available: 1, owner_id: userIds[2] },
    { name: 'Werkzeugkoffer komplett', description: '80-teiliger Werkzeugkoffer mit Schraubendrehern, Zangen und mehr.', category: 'toolboxes', image_url: '/images/werkzeugkoffer.jpg', location: 'Lippstadt, Hauptgebäude', is_available: 0, owner_id: userIds[1] },
    { name: 'Laser-Entfernungsmesser', description: 'Präzises Messwerkzeug für Distanzen bis 40m.', category: 'measuring_tools', image_url: '/images/messgeraet.jpg', location: 'Hamm, Bibliothek', is_available: 1, owner_id: userIds[0] },
    { name: 'Schraubendreher-Set', description: '32-teiliges Präzisions-Set mit Bit-Aufsätzen.', category: 'screwdrivers', image_url: '/images/schraubendreher.jpg', location: 'Lippstadt, Hauptgebäude', is_available: 1, owner_id: userIds[1] },
  ];

  const toolIds = tools.map((t) => insertTool.run(t).lastInsertRowid);

  const insertReservation = db.prepare(`
    INSERT INTO reservations (tool_id, requester_id, status, meeting_location, meeting_date, meeting_time)
    VALUES (@tool_id, @requester_id, @status, @meeting_location, @meeting_date, @meeting_time)
  `);

  insertReservation.run({
    tool_id: toolIds[0],
    requester_id: userIds[1],
    status: 'active',
    meeting_location: 'Bibliothek, Campus Hamm',
    meeting_date: '2026-05-21',
    meeting_time: '15:00',
  });

  insertReservation.run({
    tool_id: toolIds[2],
    requester_id: userIds[2],
    status: 'completed',
    meeting_location: 'Hauptgebäude, Campus Lippstadt',
    meeting_date: '2026-04-02',
    meeting_time: '10:00',
  });

  console.log('Seed complete:');
  console.log(`  ${users.length} users, ${tools.length} tools, 2 reservations`);
  console.log('Demo login: max.mustermann@stud.hshl.de / test1234');
}

seed();
