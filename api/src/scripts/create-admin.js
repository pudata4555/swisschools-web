/**
 * Creates the first admin account, or promotes an existing one.
 *
 *   node src/scripts/create-admin.js admin@swisschools.com "Full Name"
 *
 * The password is typed at the prompt, so it never appears in the shell history.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { prisma } from '../prisma.js';
import { passwordProblem } from '../password.js';

function askHidden(question) {
  const muted = new Writable({
    write(chunk, encoding, callback) {
      callback();
    },
  });
  const rl = readline.createInterface({ input: process.stdin, output: muted, terminal: true });
  process.stdout.write(question);
  return new Promise((resolve) => {
    rl.question('', (answer) => {
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });
  });
}

const [email, fullName] = process.argv.slice(2);

if (!email || !fullName) {
  console.error('Usage: node src/scripts/create-admin.js <email> "<full name>"');
  process.exit(1);
}

const password = await askHidden('Password for the admin account: ');
const problem = passwordProblem(password);
if (problem) {
  console.error(problem);
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 12);
const normalised = email.trim().toLowerCase();

const user = await prisma.user.upsert({
  where: { email: normalised },
  update: { role: 'ADMIN', active: true, emailVerified: true, passwordHash, failedLogins: 0, lockedUntil: null },
  create: { email: normalised, fullName, passwordHash, role: 'ADMIN', active: true, emailVerified: true },
});

console.log(`Admin ready: ${user.email} (id ${user.id})`);
await prisma.$disconnect();
